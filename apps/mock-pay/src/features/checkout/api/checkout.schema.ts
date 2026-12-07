export const checkoutParamsSchema = {
  type: 'object',
  required: ['id'],
  // No maxLength: an id too long to exist is a 404 page, decided by the use-cases.
  properties: { id: { type: 'string' } },
} as const;

export const confirmBodySchema = {
  type: 'object',
  required: ['action'],
  properties: { action: { type: 'string', enum: ['approve', 'reject', 'leave_pending'] } },
} as const;
