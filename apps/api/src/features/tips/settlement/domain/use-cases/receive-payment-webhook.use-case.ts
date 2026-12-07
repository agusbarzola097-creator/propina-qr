import { decideTransition, type FinalTipStatus } from '../../../domain/tip.entity.js';
import { TipNotFoundError } from '../../../domain/tip-not-found.error.js';
import { PaymentMismatchError } from '../payment-mismatch.error.js';
import type { TipSettlementRepository } from '../repositories/tip-settlement.repository.js';

export interface ReceivePaymentWebhookInput {
  readonly eventId: string;
  readonly paymentId: string;
  readonly status: FinalTipStatus;
  readonly externalReference: string;
  /** The verified body of the webhook, stored with the event. */
  readonly payload: unknown;
}

export interface ReceivePaymentWebhookOutput {
  /** True when the event had been received before, so nothing changed. */
  readonly duplicate: boolean;
}

export interface SettlementLog {
  error(fields: object, message: string): void;
}

export class ReceivePaymentWebhookUseCase {
  constructor(
    private readonly settlement: TipSettlementRepository,
    private readonly log: SettlementLog,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(input: ReceivePaymentWebhookInput): Promise<ReceivePaymentWebhookOutput> {
    const tip = await this.settlement.findTip(input.externalReference);
    if (!tip) throw new TipNotFoundError();
    if (tip.providerPaymentId !== null && tip.providerPaymentId !== input.paymentId) {
      this.log.error(
        { tipId: tip.id, eventId: input.eventId },
        'webhook payment does not match the tip payment',
      );
      throw new PaymentMismatchError();
    }

    const result = await this.settlement.recordPaymentEvent({
      tipId: tip.id,
      providerPaymentId: input.paymentId,
      providerEventId: input.eventId,
      type: 'payment.updated',
      payload: input.payload,
      transition: decideTransition(tip, input.status, this.now()),
    });
    return { duplicate: result === 'duplicate' };
  }
}
