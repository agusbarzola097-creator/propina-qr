const HTTP_URL_PATTERN = '^https?://\\S+$';
const MAX_URL_LENGTH = 2000;
const MAX_AMOUNT = 1_000_000_000;

export const createPaymentBodySchema = {
  type: 'object',
  required: [
    'amount',
    'currency',
    'description',
    'external_reference',
    'notification_url',
    'return_url',
  ],
  properties: {
    amount: { type: 'integer', minimum: 1, maximum: MAX_AMOUNT },
    currency: { type: 'string', enum: ['ARS'] },
    description: { type: 'string', minLength: 1, maxLength: 200 },
    external_reference: { type: 'string', minLength: 1, maxLength: 255 },
    notification_url: { type: 'string', maxLength: MAX_URL_LENGTH, pattern: HTTP_URL_PATTERN },
    return_url: { type: 'string', maxLength: MAX_URL_LENGTH, pattern: HTTP_URL_PATTERN },
  },
} as const;

export const paymentParamsSchema = {
  type: 'object',
  required: ['id'],
  // No maxLength: an id too long to exist is a 404 payment_not_found, decided by the use-cases.
  properties: { id: { type: 'string' } },
} as const;

export const paymentResponseSchema = {
  type: 'object',
  required: [
    'id',
    'status',
    'amount',
    'currency',
    'description',
    'external_reference',
    'notification_url',
    'return_url',
    'checkout_url',
    'created_at',
    'expires_at',
    'updated_at',
  ],
  properties: {
    id: { type: 'string' },
    status: { type: 'string', enum: ['pending', 'approved', 'rejected', 'expired'] },
    amount: { type: 'integer' },
    currency: { type: 'string' },
    description: { type: 'string' },
    external_reference: { type: 'string' },
    notification_url: { type: 'string' },
    return_url: { type: 'string' },
    checkout_url: { type: 'string' },
    created_at: { type: 'string' },
    expires_at: { type: 'string' },
    updated_at: { type: 'string' },
  },
} as const;

export const errorResponseSchema = {
  type: 'object',
  required: ['error'],
  properties: {
    error: {
      type: 'object',
      required: ['code', 'message'],
      properties: {
        code: { type: 'string' },
        message: { type: 'string' },
        param: { type: 'string' },
      },
    },
  },
} as const;
