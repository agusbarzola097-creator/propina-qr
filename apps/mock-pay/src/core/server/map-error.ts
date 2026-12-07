import { AppError, type AppErrorCode } from '../errors/app-error.js';

export interface HttpError {
  readonly status: number;
  readonly code: AppErrorCode | 'internal_error';
  readonly message: string;
  readonly param?: string;
}

const STATUS_BY_CODE: Record<AppErrorCode, number> = {
  invalid_request: 400,
  idempotency_key_missing: 400,
  unauthorized: 401,
  payment_not_found: 404,
  idempotency_key_reused: 422,
};

interface ValidationIssue {
  readonly instancePath?: string;
  readonly message?: string;
  readonly params?: { readonly missingProperty?: string };
}

interface FastifyLikeError extends Error {
  readonly statusCode?: number;
  readonly validation?: readonly ValidationIssue[];
}

function validationParam(issue: ValidationIssue): string | undefined {
  if (issue.params?.missingProperty) return issue.params.missingProperty;
  return issue.instancePath?.split('/').filter(Boolean).at(-1);
}

function fromValidation(issue: ValidationIssue): HttpError {
  const param = validationParam(issue);
  const detail = issue.message ?? 'is invalid';
  return {
    status: 400,
    code: 'invalid_request',
    message: param ? `${param} ${detail}` : detail,
    ...(param ? { param } : {}),
  };
}

// The single place that decides which status and code a thrown error becomes.
export function mapError(error: unknown): HttpError {
  if (error instanceof AppError) {
    return {
      status: STATUS_BY_CODE[error.code],
      code: error.code,
      message: error.message,
      ...(error.param ? { param: error.param } : {}),
    };
  }
  const fastifyError = error as FastifyLikeError;
  const [firstIssue] = fastifyError.validation ?? [];
  if (firstIssue) return fromValidation(firstIssue);
  const status = fastifyError.statusCode;
  if (status && status >= 400 && status < 500) {
    return { status: 400, code: 'invalid_request', message: fastifyError.message };
  }
  return { status: 500, code: 'internal_error', message: 'internal error' };
}
