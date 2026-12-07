import { errorEnvelopeSchema, type ErrorEnvelope } from '@propina/bff-contract';
import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../errors/app-error.js';
import { UpstreamHttpError } from '../errors/upstream-http-error.js';

const HTTP_UNSUPPORTED_MEDIA_TYPE = 415;
const HTTP_PAYLOAD_TOO_LARGE = 413;
const RELAYED_STATUSES = new Set([400, 404, 409, 422]);

interface Outcome {
  readonly statusCode: number;
  readonly body: ErrorEnvelope;
}

const outcome = (
  statusCode: number,
  code: string,
  message: string,
  details?: ErrorEnvelope['error']['details'],
): Outcome => ({
  statusCode,
  body: { error: { code, message, ...(details ? { details } : {}) } },
});

const internalError = () => outcome(500, 'INTERNAL_ERROR', 'Internal error');
const upstreamUnavailable = () => outcome(502, 'UPSTREAM_UNAVAILABLE', 'The api did not respond');

// The api's business errors reach the client unchanged; anything else it says is the bff's problem.
function relayUpstream(error: UpstreamHttpError, request: FastifyRequest): Outcome {
  const envelope = errorEnvelopeSchema.safeParse(error.body);
  const upstream = envelope.success ? envelope.data.error : undefined;
  if (upstream) {
    const { code, message, details } = upstream;
    if (RELAYED_STATUSES.has(error.status)) {
      return outcome(error.status, code, message, error.status === 400 ? details : undefined);
    }
    if (error.status === 401 && code === 'INVALID_CREDENTIALS') return outcome(401, code, message);
    if (error.status === 502 && code === 'PAYMENT_PROVIDER_UNAVAILABLE')
      return outcome(502, code, message);
    if (error.status === 401 && code === 'UNAUTHORIZED_CALLER') {
      request.log.error('The api rejected the internal token: check INTERNAL_API_TOKEN');
      return internalError();
    }
  }
  request.log.error({ upstreamStatus: error.status }, 'Unexpected api response');
  return upstreamUnavailable();
}

function toOutcome(error: unknown, request: FastifyRequest): Outcome {
  if (error instanceof AppError) {
    return outcome(error.statusCode, error.code, error.message, error.details);
  }
  if (error instanceof UpstreamHttpError) return relayUpstream(error, request);
  const { statusCode } = error as FastifyError;
  if (statusCode === HTTP_UNSUPPORTED_MEDIA_TYPE) {
    return outcome(statusCode, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json');
  }
  if (statusCode === HTTP_PAYLOAD_TOO_LARGE) {
    return outcome(statusCode, 'PAYLOAD_TOO_LARGE', 'Request body too large');
  }
  if (statusCode !== undefined && statusCode >= 400 && statusCode < 500) {
    return outcome(400, 'VALIDATION_ERROR', (error as FastifyError).message);
  }
  request.log.error({ err: error }, 'Unhandled error');
  return internalError();
}

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error: unknown, request: FastifyRequest, reply: FastifyReply) => {
    const { statusCode, body } = toOutcome(error, request);
    return reply.code(statusCode).send(body);
  });
  app.setNotFoundHandler((_request, reply) =>
    reply.code(404).send(outcome(404, 'NOT_FOUND', 'Route not found').body),
  );
}
