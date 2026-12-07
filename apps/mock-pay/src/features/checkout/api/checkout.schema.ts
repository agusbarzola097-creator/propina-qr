export const checkoutParamsSchema = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'string', maxLength: 64 } },
} as const;

export const confirmBodySchema = {
  type: 'object',
  required: ['action'],
  properties: { action: { type: 'string', enum: ['approve', 'reject', 'leave_pending'] } },
} as const;
