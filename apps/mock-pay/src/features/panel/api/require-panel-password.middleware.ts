import type { FastifyReply, FastifyRequest } from 'fastify';
import { safeEqual } from '../../../core/auth/safe-equal.js';
import { UnauthorizedError } from '../../../core/errors/app-error.js';

const BASIC_PREFIX = 'Basic ';
const PANEL_USER = 'admin';

function parseBasic(header: string | undefined): { user: string; password: string } | null {
  if (!header?.startsWith(BASIC_PREFIX)) return null;
  const decoded = Buffer.from(header.slice(BASIC_PREFIX.length), 'base64').toString('utf8');
  const separator = decoded.indexOf(':');
  if (separator < 0) return null;
  return { user: decoded.slice(0, separator), password: decoded.slice(separator + 1) };
}

// An empty password leaves the panel open, as the contract says.
export function requirePanelPassword(password: string) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (password === '') return;
    const credentials = parseBasic(request.headers.authorization);
    // Both comparisons always run, so a wrong user name is not distinguishable by timing.
    const userMatches = safeEqual(credentials?.user ?? '', PANEL_USER);
    const passwordMatches = safeEqual(credentials?.password ?? '', password);
    if (credentials && userMatches && passwordMatches) return;
    reply.header('WWW-Authenticate', 'Basic realm="MockPay", charset="UTF-8"');
    throw new UnauthorizedError();
  };
}
