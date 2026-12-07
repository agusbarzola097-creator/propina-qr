export type AppErrorCode =
  | 'invalid_request'
  | 'idempotency_key_missing'
  | 'unauthorized'
  | 'payment_not_found'
  | 'idempotency_key_reused';

export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    message: string,
    readonly param?: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidRequestError extends AppError {
  constructor(message: string, param?: string) {
    super('invalid_request', message, param);
  }
}

export class IdempotencyKeyMissingError extends AppError {
  constructor() {
    super(
      'idempotency_key_missing',
      'Idempotency-Key header is required (1 to 255 printable ASCII characters)',
    );
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'missing or invalid credentials') {
    super('unauthorized', message);
  }
}

export class PaymentNotFoundError extends AppError {
  constructor() {
    super('payment_not_found', 'payment not found');
  }
}

export class IdempotencyKeyReusedError extends AppError {
  constructor() {
    super('idempotency_key_reused', 'Idempotency-Key was already used with a different request');
  }
}
