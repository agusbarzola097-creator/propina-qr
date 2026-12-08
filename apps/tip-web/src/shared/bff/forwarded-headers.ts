// The two headers the bff needs from the original request: the client's IP for its rate limit
// and the id that ties the logs together. Same pair the `/api/*` proxy relays.
const FORWARDED = ['x-forwarded-for', 'x-request-id'] as const;

export function pickForwardedHeaders(incoming: Pick<Headers, 'get'>): Record<string, string> {
  const picked: Record<string, string> = {};
  for (const name of FORWARDED) {
    const value = incoming.get(name);
    if (value) picked[name] = value;
  }
  return picked;
}
