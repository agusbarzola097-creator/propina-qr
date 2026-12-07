export interface PanelPayment {
  readonly id: string;
  readonly createdAt: Date;
  readonly amount: number;
  readonly currency: string;
  readonly status: string;
  readonly externalReference: string;
  readonly expiresAt: Date;
}

export interface PanelDelivery {
  readonly eventId: string;
  readonly paymentId: string;
  /** The payment status the event announced. */
  readonly notifiedStatus: string;
  readonly status: string;
  readonly attempts: number;
  readonly lastResult: string | null;
  readonly lastAttemptAt: Date | null;
  readonly nextAttemptAt: Date | null;
}

export interface PanelReadModel {
  recentPayments(limit: number): Promise<PanelPayment[]>;
  recentDeliveries(limit: number): Promise<PanelDelivery[]>;
}
