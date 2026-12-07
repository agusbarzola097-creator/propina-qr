import type {
  CreateTipBody,
  CreateTipResponse,
  PublicStaff,
  TipResult,
} from '@propina/bff-contract';

/** The api's staff answer: the public shape minus the initials the bff adds. */
export type ApiPublicStaff = Omit<PublicStaff, 'initials'>;

export interface CreateTipRequest {
  readonly idempotencyKey: string;
  readonly body: CreateTipBody;
}

export interface TipRepository {
  getStaffByCode(publicCode: string): Promise<ApiPublicStaff>;
  createTip(request: CreateTipRequest): Promise<CreateTipResponse>;
  getTip(tipId: string): Promise<TipResult>;
}
