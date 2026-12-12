export interface ErrorDetail {
  readonly path: string;
  readonly message: string;
}

export abstract class AppError extends Error {
  abstract readonly statusCode: number;

  constructor(
    readonly code: string,
    message: string,
    readonly details?: readonly ErrorDetail[],
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  readonly statusCode = 400;

  constructor(message: string, details: readonly ErrorDetail[] = []) {
    super('VALIDATION_ERROR', message, details);
  }
}

export class BadRequestError extends AppError {
  readonly statusCode = 400;
}

export class UnauthorizedError extends AppError {
  readonly statusCode = 401;
}

export class NotFoundError extends AppError {
  readonly statusCode = 404;
}

export class ConflictError extends AppError {
  readonly statusCode = 409;
}

export class UnprocessableError extends AppError {
  readonly statusCode = 422;
}

export class UnsupportedMediaTypeError extends AppError {
  readonly statusCode = 415;

  constructor() {
    super('UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json');
  }
}

export class BadGatewayError extends AppError {
  readonly statusCode = 502;
}
