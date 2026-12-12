import type { Tip } from '../../domain/tip.entity.js';
import type {
  PaymentEventCommand,
  PaymentEventResult,
  ReconcilableTip,
  ReconciliationWindow,
  TipSettlementRepository,
} from '../domain/repositories/tip-settlement.repository.js';

export class FakeTipSettlementRepository implements TipSettlementRepository {
  readonly tips = new Map<string, Tip>();
  readonly events: PaymentEventCommand[] = [];
  readonly expired: string[] = [];
  claimable: ReconcilableTip[] = [];
  lastWindow: ReconciliationWindow | undefined;

  async findTip(tipId: string): Promise<Tip | null> {
    return this.tips.get(tipId) ?? null;
  }

  async recordPaymentEvent(command: PaymentEventCommand): Promise<PaymentEventResult> {
    if (this.events.some((event) => event.providerEventId === command.providerEventId)) {
      return 'duplicate';
    }
    this.events.push(command);
    return 'recorded';
  }

  async expireWithoutPayment(tipId: string): Promise<void> {
    this.expired.push(tipId);
  }

  async claimForReconciliation(window: ReconciliationWindow): Promise<ReconcilableTip[]> {
    this.lastWindow = window;
    return this.claimable;
  }
}
