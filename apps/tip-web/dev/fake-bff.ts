// Dev-only stand-in for the bff's /tip/* routes while `POST /tip/tips` and `GET /tip/tips/{id}`
// wait on the api. Every body it sends is parsed with the @propina/bff-contract schemas first,
// so it cannot drift from the contract. Run: npm run dev:fake-bff -w @propina/tip-web
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import {
  createTipBodySchema,
  createTipResponseSchema,
  errorEnvelopeSchema,
  publicStaffSchema,
  tipResultSchema,
  uuidSchema,
} from '@propina/bff-contract';

const PORT = Number(process.env.FAKE_BFF_PORT ?? 4010);
const ORIGIN = `http://localhost:${PORT}`;
// Where the checkout's "Volver al comercio" link points: the tip-web origin under test.
const TIP_WEB_ORIGIN = (process.env.TIP_WEB_ORIGIN ?? 'http://localhost:3000').replace(/\/+$/, '');
const AMOUNT = {
  minCents: 10_000,
  maxCents: 10_000_000,
  suggestedCents: [100_000, 200_000, 500_000],
};
const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#b98b63"/><circle cx="20" cy="16" r="7" fill="#f4e3d3"/></svg>')}`;

const STAFF: Record<string, { displayName: string; initials: string; avatarUrl: string | null }> = {
  '7KQ2M9XH4P': { displayName: 'Ana Pérez', initials: 'AP', avatarUrl: PHOTO },
  MZ3H8V1D6R: { displayName: 'Bruno Díaz', initials: 'BD', avatarUrl: null },
  P5W9E2KT7A: {
    displayName:
      'María de los Ángeles Fernández de la Vega y Sánchez-Echeverría de Alvear Martínez',
    initials: 'MM',
    avatarUrl: null,
  },
  BAD4P4070X: {
    displayName: 'Carla Gómez',
    initials: 'CG',
    avatarUrl: 'http://127.0.0.1:9/no.jpg',
  },
};

type CreateMode =
  | 'ok'
  | 'slow'
  | 'network'
  | 'provider-502'
  | 'rate-limited'
  | 'out-of-range'
  | 'refused'
  | 'not-found';
const state = { create: 'ok' as CreateMode, staffFails: false };
const sentKeys: string[] = [];
const created = new Map<string, { createdAt: number; code: string; cents: number }>();
// What a key already created, so the same key and body replay the same 201.
const byKey = new Map<string, { tipId: string; body: string }>();

const fixedTip = (n: number) => `00000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
const FIXED: Record<
  string,
  'approved' | 'pending' | 'rejected' | 'expired' | 'missing' | 'down' | 'approves-in-10s'
> = {
  [fixedTip(1)]: 'approved',
  [fixedTip(2)]: 'pending',
  [fixedTip(3)]: 'rejected',
  [fixedTip(6)]: 'expired',
  [fixedTip(7)]: 'missing',
  [fixedTip(8)]: 'down',
  [fixedTip(9)]: 'approves-in-10s',
};
const firstSeen = new Map<string, number>();

function send(
  res: ServerResponse,
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
) {
  res.writeHead(status, { 'content-type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
}
function fail(res: ServerResponse, status: number, code: string, headers?: Record<string, string>) {
  send(res, status, errorEnvelopeSchema.parse({ error: { code, message: code } }), headers);
}
async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return undefined;
  }
}

function tipResult(
  id: string,
  status: 'approved' | 'pending' | 'rejected' | 'expired',
  cents = 200_000,
  code = '7KQ2M9XH4P',
) {
  const staff = STAFF[code] ?? STAFF['7KQ2M9XH4P']!;
  return tipResultSchema.parse({
    tipId: id,
    status,
    amountCents: cents,
    currency: 'ARS',
    staff: { displayName: staff.displayName, publicCode: code },
    restaurant: { name: 'Bar Central' },
    paidAt: status === 'approved' ? new Date().toISOString() : null,
  });
}

function getTip(res: ServerResponse, id: string) {
  const fixed = FIXED[id];
  if (fixed === 'missing') return fail(res, 404, 'TIP_NOT_FOUND');
  if (fixed === 'down') return fail(res, 502, 'UPSTREAM_UNAVAILABLE');
  if (fixed === 'approves-in-10s') {
    const seen = firstSeen.get(id) ?? Date.now();
    firstSeen.set(id, seen);
    return send(res, 200, tipResult(id, Date.now() - seen > 10_000 ? 'approved' : 'pending'));
  }
  if (fixed) return send(res, 200, tipResult(id, fixed));
  const tip = created.get(id);
  if (!tip) return fail(res, 404, 'TIP_NOT_FOUND');
  const status = Date.now() - tip.createdAt > 5_000 ? 'approved' : 'pending';
  send(res, 200, tipResult(id, status, tip.cents, tip.code));
}

function sendCreated(res: ServerResponse, tipId: string) {
  const checkoutUrl = `${ORIGIN}/checkout/${tipId}`;
  send(res, 201, createTipResponseSchema.parse({ tipId, checkoutUrl }));
}

async function postTip(req: IncomingMessage, res: ServerResponse) {
  const key = uuidSchema.safeParse(req.headers['idempotency-key']);
  const body = createTipBodySchema.safeParse(await readBody(req));
  if (!key.success || !body.success) return fail(res, 400, 'VALIDATION_ERROR');
  sentKeys.push(key.data);
  const bodyJson = JSON.stringify(body.data);
  const replay = byKey.get(key.data);
  if (replay) {
    if (replay.body !== bodyJson) return fail(res, 422, 'IDEMPOTENCY_KEY_REUSED');
    return sendCreated(res, replay.tipId);
  }
  const failures: Partial<Record<CreateMode, () => void>> = {
    network: () => req.socket.destroy(),
    'provider-502': () => fail(res, 502, 'PAYMENT_PROVIDER_UNAVAILABLE'),
    'rate-limited': () => fail(res, 429, 'RATE_LIMITED', { 'retry-after': '60' }),
    'out-of-range': () => fail(res, 422, 'AMOUNT_OUT_OF_RANGE'),
    refused: () => fail(res, 409, 'TIP_NOT_PAYABLE'),
    'not-found': () => fail(res, 404, 'STAFF_NOT_FOUND'),
  };
  const failure = failures[state.create];
  if (failure) return failure();
  if (state.create === 'slow') await new Promise((done) => setTimeout(done, 3_000));
  const id = randomUUID();
  byKey.set(key.data, { tipId: id, body: bodyJson });
  created.set(id, {
    createdAt: Date.now(),
    code: body.data.publicCode,
    cents: body.data.amountCents,
  });
  sendCreated(res, id);
}

function control(url: URL, res: ServerResponse) {
  const create = url.searchParams.get('create');
  if (create) state.create = create as CreateMode;
  const staffFails = url.searchParams.get('staffFails');
  if (staffFails) state.staffFails = staffFails === 'true';
  send(res, 200, { ...state, idempotencyKeysReceived: sentKeys });
}

function checkout(res: ServerResponse, id: string) {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(
    `<h1>Checkout falso</h1><p>${id}</p><a href="${TIP_WEB_ORIGIN}/resultado/${id}?payment_id=pay_x&status=approved">Volver al comercio</a>`,
  );
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', ORIGIN);
  const parts = url.pathname.split('/').filter(Boolean);
  if (url.pathname === '/__mode') return control(url, res);
  if (parts[0] === 'checkout' && parts[1]) return checkout(res, parts[1]);
  if (parts[0] === 'tip' && parts[1] === 'staff' && parts[2] && req.method === 'GET') {
    const staff = STAFF[parts[2]];
    if (state.staffFails) return fail(res, 502, 'UPSTREAM_UNAVAILABLE');
    if (!staff) return fail(res, 404, 'STAFF_NOT_FOUND');
    const body = {
      publicCode: parts[2],
      ...staff,
      restaurant: { name: 'Bar Central' },
      currency: 'ARS',
      amount: AMOUNT,
    };
    return send(res, 200, publicStaffSchema.parse(body));
  }
  if (parts[0] === 'tip' && parts[1] === 'tips' && req.method === 'POST')
    return void postTip(req, res);
  if (parts[0] === 'tip' && parts[1] === 'tips' && parts[2]) return getTip(res, parts[2]);
  fail(res, 404, 'NOT_FOUND');
}).listen(PORT, () => console.log(`fake bff on ${ORIGIN}`));
