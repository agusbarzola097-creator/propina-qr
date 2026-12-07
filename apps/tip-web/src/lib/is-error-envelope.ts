import { errorEnvelopeSchema, type ErrorEnvelope } from '@propina/bff-contract';

export function isErrorEnvelope(value: unknown): value is ErrorEnvelope {
  return errorEnvelopeSchema.safeParse(value).success;
}
