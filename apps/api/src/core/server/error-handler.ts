import type { FastifyError, FastifyInstance } from 'fastify';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';
import { AppError, type ErrorDetail } from '../errors/app-error.js';

interface ErrorEnvelope {
  error: { code: string; message: string; details?: readonly ErrorDetail[] };
}

const FASTIFY_UNSUPPORTED_MEDIA_TYPE = 'FST_ERR_CTP_INVALID_MEDIA_TYPE';

function envelope(code: string, message: string, details?: readonly ErrorDetail[]): ErrorEnvelope {
  return { error: { code, message, ...(details ? { details } : {}) } };
}

function toDetails(error: FastifyError): ErrorDetail[] {
  if (!hasZodFastifySchemaValidationErrors(error)) return [];
  return error.validation.map((issue) => ({
    path: issue.instancePath.replace(/^\//, '').replaceAll('/', '.'),
    message: issue.message ?? 'Invalid value',
  }));
}

function describeDetails(details: readonly ErrorDetail[], fallback: string): string {
  const first = details[0];
  if (!first) return fallback;
  return first.path ? `${first.path}: ${first.message}` : first.message;
}

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof AppError) {
      return reply
        .code(error.statusCode)
        .send(
          envelope(error.code, error.message, error.details?.length ? error.details : undefined),
        );
    }
    if (hasZodFastifySchemaValidationErrors(error)) {
      const details = toDetails(error);
      return reply
        .code(400)
        .send(envelope('VALIDATION_ERROR', describeDetails(details, error.message), details));
    }
    if (error.code === FASTIFY_UNSUPPORTED_MEDIA_TYPE) {
      return reply
        .code(415)
        .send(envelope('UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json'));
    }
    if (error.statusCode !== undefined && error.statusCode >= 400 && error.statusCode < 500) {
      return reply.code(400).send(envelope('VALIDATION_ERROR', error.message, []));
    }
    request.log.error({ err: error }, 'unhandled error');
    return reply.code(500).send(envelope('INTERNAL_ERROR', 'Internal server error'));
  });

  app.setNotFoundHandler((_request, reply) =>
    reply.code(404).send(envelope('NOT_FOUND', 'Route not found')),
  );
}
