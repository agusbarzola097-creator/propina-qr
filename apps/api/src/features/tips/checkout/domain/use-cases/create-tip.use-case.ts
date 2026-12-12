import type { ProviderRequestSnapshot, Tip } from '../../../domain/tip.entity.js';
import { IdempotencyKeyReusedError } from '../idempotency-key-reused.error.js';
import { ensureTipAmountInRange } from '../tip-amount.rule.js';
import { TipNotPayableError } from '../tip-not-payable.error.js';
import { fingerprintTipRequest } from '../tip-request-fingerprint.rule.js';
import { TipStaffNotFoundError } from '../tip-staff-not-found.error.js';
import type { PaymentProviderRepository } from '../repositories/payment-provider.repository.js';
import type { TipRepository } from '../repositories/tip.repository.js';
import type { TipStaff, TipStaffRepository } from '../repositories/tip-staff.repository.js';

export interface CreateTipInput {
  readonly idempotencyKey: string;
  readonly publicCode: string;
  readonly amountCents: number;
  readonly message?: string | undefined;
  readonly payerName?: string | undefined;
}
export interface CreateTipOutput {
  readonly tipId: string;
  readonly checkoutUrl: string;
}

/** Where the provider calls back and sends the payer, as configured now. */
export interface ProviderCallbackUrls {
  readonly notificationUrl: string;
  readonly returnBaseUrl: string;
}

// mock-pay rejects a longer description.
const DESCRIPTION_MAX_LENGTH = 200;

// Code points, not UTF-16 units, so an emoji is never cut in half.
const truncateByCodePoints = (text: string, max: number): string =>
  Array.from(text).slice(0, max).join('');

export class CreateTipUseCase {
  constructor(
    private readonly tips: TipRepository,
    private readonly staff: TipStaffRepository,
    private readonly provider: PaymentProviderRepository,
    private readonly callbacks: ProviderCallbackUrls,
  ) {}

  async execute(input: CreateTipInput): Promise<CreateTipOutput> {
    const staff = await this.staff.findActiveByPublicCode(input.publicCode);
    if (!staff) throw new TipStaffNotFoundError();
    ensureTipAmountInRange(input.amountCents);

    const fingerprint = fingerprintTipRequest(input);
    const tip =
      (await this.findReusable(input.idempotencyKey, fingerprint)) ??
      (await this.tips.insertPending({
        staffId: staff.id,
        restaurantId: staff.restaurantId,
        amountCents: input.amountCents,
        message: input.message?.trim() || null,
        payerName: input.payerName?.trim() || null,
        idempotencyKey: input.idempotencyKey,
        requestFingerprint: fingerprint,
        providerRequest: this.snapshotFor(staff),
      })) ??
      // Another request with the same key inserted between our lookup and our insert.
      (await this.findReusable(input.idempotencyKey, fingerprint));
    if (!tip) throw new TipNotPayableError();

    if (tip.checkoutUrl) return { tipId: tip.id, checkoutUrl: tip.checkoutUrl };
    if (tip.status !== 'pending') throw new TipNotPayableError();

    const payment = await this.provider.createPayment({
      tipId: tip.id,
      amountCents: input.amountCents,
      // A tip from before the snapshot existed falls back to the current data.
      ...(tip.providerRequest ?? this.snapshotFor(staff)),
    });
    // The tip may have expired or been settled while mock-pay was answering.
    const attached = await this.tips.attachPayment(tip.id, {
      providerPaymentId: payment.id,
      checkoutUrl: payment.checkoutUrl,
    });
    if (!attached) throw new TipNotPayableError();
    return { tipId: tip.id, checkoutUrl: payment.checkoutUrl };
  }

  private snapshotFor(staff: TipStaff): ProviderRequestSnapshot {
    return {
      description: truncateByCodePoints(
        `Propina para ${staff.displayName} en ${staff.restaurantName}`,
        DESCRIPTION_MAX_LENGTH,
      ),
      ...this.callbacks,
    };
  }

  private async findReusable(idempotencyKey: string, fingerprint: string): Promise<Tip | null> {
    const existing = await this.tips.findByIdempotencyKey(idempotencyKey);
    if (existing && existing.requestFingerprint !== fingerprint) {
      throw new IdempotencyKeyReusedError();
    }
    return existing;
  }
}
