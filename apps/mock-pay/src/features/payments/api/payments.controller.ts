import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Payment } from '../domain/entities/payment.entity.js';
import type { CreatePaymentUseCase } from '../domain/use-cases/create-payment.use-case.js';
import type { GetPaymentUseCase } from '../domain/use-cases/get-payment.use-case.js';

interface CreatePaymentBody {
  amount: number;
  currency: 'ARS';
  description: string;
  external_reference: string;
  notification_url: string;
  return_url: string;
}

export interface PaymentsControllerDeps {
  readonly createPayment: CreatePaymentUseCase;
  readonly getPayment: GetPaymentUseCase;
  readonly publicUrl: string;
}

// A repeated header is not a usable key.
const singleHeader = (value: string | string[] | undefined) =>
  Array.isArray(value) ? undefined : value;

function toWire(payment: Payment, publicUrl: string) {
  return {
    id: payment.id,
    status: payment.status,
    amount: payment.amount,
    currency: payment.currency,
    description: payment.description,
    external_reference: payment.externalReference,
    notification_url: payment.notificationUrl,
    return_url: payment.returnUrl,
    checkout_url: `${publicUrl}/checkout/${payment.id}`,
    created_at: payment.createdAt.toISOString(),
    expires_at: payment.expiresAt.toISOString(),
    updated_at: payment.updatedAt.toISOString(),
  };
}

export function createPaymentsController({
  createPayment,
  getPayment,
  publicUrl,
}: PaymentsControllerDeps) {
  return {
    async create(request: FastifyRequest<{ Body: CreatePaymentBody }>, reply: FastifyReply) {
      const body = request.body;
      const { payment, replayed } = await createPayment.execute({
        idempotencyKey: singleHeader(request.headers['idempotency-key']),
        amount: body.amount,
        currency: body.currency,
        description: body.description,
        externalReference: body.external_reference,
        notificationUrl: body.notification_url,
        returnUrl: body.return_url,
      });
      if (replayed) reply.header('Idempotent-Replayed', 'true');
      return reply.status(201).send(toWire(payment, publicUrl));
    },

    async get(request: FastifyRequest<{ Params: { id: string } }>) {
      const { payment } = await getPayment.execute({ paymentId: request.params.id });
      return toWire(payment, publicUrl);
    },
  };
}
