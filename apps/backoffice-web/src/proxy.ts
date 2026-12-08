import { NextResponse, type NextRequest } from 'next/server';
import { loginHref } from '@/features/auth/lib/routes';
import { CURRENT_URL_HEADER, LOGIN_PATH, hasSessionCookie } from '@/shared/session/login-href';

// Only checks that a session cookie exists; the bff's 401 is the authority (ADR 0005).
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const here = `${pathname}${search}`;
  const cookieNames = request.cookies.getAll().map((cookie) => cookie.name);

  if (pathname !== LOGIN_PATH && !hasSessionCookie(cookieNames)) {
    const target = request.nextUrl.clone();
    const [path = '', query = ''] = loginHref({ returnTo: here }).split('?');
    target.pathname = path;
    target.search = query ? `?${query}` : '';
    return NextResponse.redirect(target);
  }

  const headers = new Headers(request.headers);
  headers.set(CURRENT_URL_HEADER, here);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ['/((?!api|health|_next/static|_next/image|favicon.ico).*)'],
};
