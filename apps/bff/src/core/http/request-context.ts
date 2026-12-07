import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestContext {
  readonly requestId: string;
  actorId?: string;
}

/** Lets the upstream transport stamp X-Request-Id and X-Actor-Id without every port carrying them. */
export const requestContext = new AsyncLocalStorage<RequestContext>();

export function setActor(actorId: string): void {
  const context = requestContext.getStore();
  if (context) context.actorId = actorId;
}
