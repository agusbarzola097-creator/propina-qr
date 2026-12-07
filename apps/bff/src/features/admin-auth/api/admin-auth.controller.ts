import { SESSION_COOKIE_NAME, type AdminResponse, type LoginBody } from '@propina/bff-contract';
import type { FastifyReply } from 'fastify';
import { encodeSession, nowInSeconds, type Session } from '../../../core/auth/session.js';
import type { AdminCredentialsRepository } from '../domain/admin-credentials.repository.js';

export interface SessionCookieSettings {
  readonly ttlSeconds: number;
  readonly secure: boolean;
}

export class AdminAuthController {
  constructor(
    private readonly credentials: AdminCredentialsRepository,
    private readonly cookie: SessionCookieSettings,
  ) {}

  async login(body: LoginBody, reply: FastifyReply): Promise<AdminResponse> {
    const admin = await this.credentials.verify(body);
    const session: Session = {
      sub: admin.id,
      email: admin.email,
      role: admin.role,
      exp: nowInSeconds() + this.cookie.ttlSeconds,
    };
    this.setCookie(reply, encodeSession(session), this.cookie.ttlSeconds);
    return { admin };
  }

  logout(reply: FastifyReply): void {
    this.setCookie(reply, '', 0);
  }

  me(session: Session): AdminResponse {
    return { admin: { id: session.sub, email: session.email, role: session.role } };
  }

  private setCookie(reply: FastifyReply, value: string, maxAge: number): void {
    reply.setCookie(SESSION_COOKIE_NAME, value, {
      signed: value !== '',
      httpOnly: true,
      secure: this.cookie.secure,
      sameSite: 'lax',
      path: '/',
      maxAge,
    });
  }
}
