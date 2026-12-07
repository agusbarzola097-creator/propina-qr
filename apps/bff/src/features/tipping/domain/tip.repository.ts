import type { CreateTipBody, CreateTipResponse, TipResult } from '@propina/bff-contract';

/** The api's staff answer: what the public tip page shows, minus the initials the bff adds. */
export interface ApiPublicStaff {
  readonly publicCode: string;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly restaurant: { readonly name: string };
  readonly currency: 'ARS';
  readonly amount: {
    readonly minCents: number;
    readonly maxCents: number;
    readonly suggestedCents: readonly number[];
  };
}

export interface CreateTipRequest {
  readonly idempotencyKey: string;
  readonly body: CreateTipBody;
}

export interface TipRepository {
  getStaffByCode(publicCode: string): Promise<ApiPublicStaff>;
  createTip(request: CreateTipRequest): Promise<CreateTipResponse>;
  getTip(tipId: string): Promise<TipResult>;
}
