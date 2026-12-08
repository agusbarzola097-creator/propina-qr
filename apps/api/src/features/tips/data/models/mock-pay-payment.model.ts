import { z } from 'zod';

// The part of mock-pay's payment (docs/contracts/mock-pay.md) the api reads; the rest is ignored.
export const mockPayPaymentSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['pending', 'approved', 'rejected', 'expired']),
  checkout_url: z.url({ protocol: /^https?$/ }),
});

export type MockPayPayment = z.infer<typeof mockPayPaymentSchema>;
