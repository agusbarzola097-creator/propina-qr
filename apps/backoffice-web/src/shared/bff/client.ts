import { loginHref } from '../session/login-href';
import { BffError, isBffError, networkError } from './error';
import { expectNoContent, parseResponse, type ResponseSchema } from './parse-response';

type Method = 'POST' | 'PATCH';

async function send(method: Method, path: string, body: unknown): Promise<Response> {
  try {
    return await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw networkError();
  }
}

function leaveExpiredSession(error: unknown): void {
  if (!isBffError(error) || !error.isUnauthenticated) return;
  const here = `${window.location.pathname}${window.location.search}`;
  window.location.assign(loginHref({ expired: true, returnTo: here }));
}

/** A mutation from the browser, through the same-origin `/api` proxy. Failures throw BffError. */
export async function bffMutate<T>(
  method: Method,
  path: string,
  body: unknown,
  schema: ResponseSchema<T>,
): Promise<T> {
  try {
    return await parseResponse(await send(method, path, body), schema);
  } catch (error) {
    leaveExpiredSession(error);
    throw error instanceof BffError ? error : networkError();
  }
}

export async function bffMutateNoContent(
  method: Method,
  path: string,
  body?: unknown,
): Promise<void> {
  try {
    await expectNoContent(await send(method, path, body));
  } catch (error) {
    leaveExpiredSession(error);
    throw error instanceof BffError ? error : networkError();
  }
}
