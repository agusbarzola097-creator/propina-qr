import { randomUUID } from 'node:crypto';
import type { Tip } from '../../domain/tip.entity.js';
import type { NewTip, TipPayment, TipRepository } from '../domain/repositories/tip.repository.js';

export class FakeTipRepository implements TipRepository {
  readonly tips = new Map<string, Tip & { idempotencyKey: string }>();

  async findByIdempotencyKey(idempotencyKey: string): Promise<Tip | null> {
    return [...this.tips.values()].find((tip) => tip.idempotencyKey === idempotencyKey) ?? null;
  }

  async insertPending(tip: NewTip): Promise<Tip | null> {
    if (await this.findByIdempotencyKey(tip.idempotencyKey)) return null;
    const created = {
      id: randomUUID(),
      status: 'pending' as const,
      providerPaymentId: null,
      checkoutUrl: null,
      requestFingerprint: tip.requestFingerprint,
      providerRequest: tip.providerRequest,
      idempotencyKey: tip.idempotencyKey,
    };
    this.tips.set(created.id, created);
    return created;
  }

  async attachPayment(tipId: string, payment: TipPayment): Promise<boolean> {
    const tip = this.tips.get(tipId);
    const free =
      tip?.providerPaymentId === null || tip?.providerPaymentId === payment.providerPaymentId;
    if (!tip || tip.status !== 'pending' || !free) return false;
    this.tips.set(tipId, { ...tip, ...payment });
    return true;
  }
}
