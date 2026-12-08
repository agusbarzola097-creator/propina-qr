import { randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

export const FAKE_MOCK_PAY_API_KEY = 'fake-mock-pay-api-key';

export interface FakePayment {
  id: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  checkout_url: string;
  external_reference: string;
}

const MAX_DESCRIPTION_LENGTH = 200;
const MAX_URL_LENGTH = 2000;

export interface RecordedRequest {
  readonly method: string;
  readonly path: string;
  readonly authorization: string | undefined;
  readonly idempotencyKey: string | undefined;
  readonly body: Record<string, unknown> | undefined;
}

// An HTTP stand-in for mock-pay that follows docs/contracts/mock-pay.md for the two calls
// the api makes: a repeated Idempotency-Key with the same body returns the same payment, with
// another body answers 422 idempotency_key_reused, and the field limits answer 400.
export class FakeMockPay {
  readonly requests: RecordedRequest[] = [];
  readonly payments = new Map<string, FakePayment>();
  /** 'down' answers 503; 'hang' never answers, so the caller's timeout fires. */
  mode: 'up' | 'down' | 'hang' = 'up';
  /** Runs after a payment is created and before the reply: where a race fits. */
  beforeCreateReply: (() => Promise<void>) | undefined;
  private readonly byKey = new Map<string, { body: string; payment: FakePayment }>();
  private readonly server: Server;

  private constructor() {
    this.server = createServer((request, response) => void this.handle(request, response));
  }

  static async start(): Promise<FakeMockPay> {
    const fake = new FakeMockPay();
    await new Promise<void>((resolve) => fake.server.listen(0, '127.0.0.1', resolve));
    return fake;
  }

  get url(): string {
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }

  setStatus(paymentId: string, status: FakePayment['status']): void {
    const payment = this.payments.get(paymentId);
    if (!payment) throw new Error(`unknown payment ${paymentId}`);
    payment.status = status;
  }

  async close(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise<void>((resolve) => this.server.close(() => resolve()));
  }

  private async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);
    const raw = Buffer.concat(chunks).toString('utf8');
    const path = request.url ?? '';
    this.requests.push({
      method: request.method ?? '',
      path,
      authorization: request.headers.authorization,
      idempotencyKey: request.headers['idempotency-key'] as string | undefined,
      body: raw ? (JSON.parse(raw) as Record<string, unknown>) : undefined,
    });
    if (this.mode === 'hang') return;
    if (this.mode === 'down') return this.send(response, 503, {});
    if (request.headers.authorization !== `Bearer ${FAKE_MOCK_PAY_API_KEY}`) {
      return this.send(response, 401, { error: { code: 'unauthorized' } });
    }
    if (request.method === 'POST' && path === '/v1/payments') {
      return await this.createPayment(
        request,
        response,
        JSON.parse(raw) as Record<string, unknown>,
      );
    }
    const found = /^\/v1\/payments\/(.+)$/.exec(path);
    const payment = found?.[1] ? this.payments.get(found[1]) : undefined;
    if (request.method === 'GET' && payment) return this.send(response, 200, payment);
    return this.send(response, 404, { error: { code: 'payment_not_found' } });
  }

  private async createPayment(
    request: IncomingMessage,
    response: ServerResponse,
    body: Record<string, unknown>,
  ): Promise<void> {
    const key = request.headers['idempotency-key'] as string;
    const invalid = invalidParam(body);
    if (invalid) {
      return this.send(response, 400, { error: { code: 'invalid_request', param: invalid } });
    }
    const canonical = JSON.stringify(Object.entries(body).sort(([a], [b]) => a.localeCompare(b)));
    const previous = this.byKey.get(key);
    if (previous && previous.body !== canonical) {
      return this.send(response, 422, { error: { code: 'idempotency_key_reused' } });
    }
    if (previous) return this.send(response, 201, previous.payment);
    const id = `pay_${randomBytes(18).toString('base64url').replace(/[-_]/g, 'a').slice(0, 24)}`;
    const payment: FakePayment = {
      id,
      status: 'pending',
      checkout_url: `${this.url}/checkout/${id}`,
      external_reference: String(body.external_reference),
    };
    this.payments.set(id, payment);
    this.byKey.set(key, { body: canonical, payment });
    await this.beforeCreateReply?.();
    return this.send(response, 201, payment);
  }

  private send(response: ServerResponse, status: number, body: object): void {
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(body));
  }
}

// The first field outside the contract's limits, or null.
function invalidParam(body: Record<string, unknown>): string | null {
  const description = body.description;
  if (typeof description !== 'string' || description.length < 1) return 'description';
  if (Array.from(description).length > MAX_DESCRIPTION_LENGTH) return 'description';
  for (const field of ['notification_url', 'return_url']) {
    const value = body[field];
    if (typeof value !== 'string' || value.length > MAX_URL_LENGTH) return field;
  }
  return null;
}
