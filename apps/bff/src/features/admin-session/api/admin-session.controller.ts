import { SESSION_COOKIE_NAME, type AdminResponse, type LoginBody } from '@propina/bff-contract';
import type { FastifyReply } from 'fastify';
import { encodeSession, type Session } from '../../../core/auth/session.js';
import { UnauthenticatedError } from '../../../core/errors/app-error.js';
import type { LoginUseCase } from '../domain/login.use-case.js';

const HTTP_NO_CONTENT = 204;

export interface SessionCookieSettings {
  readonly ttlSeconds: number;
  readonly secure: boolean;
}

export class AdminSessionController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly cookie: SessionCookieSettings,
  ) {}

  async login(body: LoginBody, reply: FastifyReply): Promise<AdminResponse> {
    const { admin, session } = await this.loginUseCase.execute(body);
    this.setCookie(reply, encodeSession(session), this.cookie.ttlSeconds);
    return { admin };
  }

  logout(reply: FastifyReply): FastifyReply {
    this.setCookie(reply, '', 0);
    return reply.code(HTTP_NO_CONTENT).send();
  }

  me(session: Session | undefined): AdminResponse {
    if (!session) throw new UnauthenticatedError();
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
