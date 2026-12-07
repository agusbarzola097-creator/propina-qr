// A type alias, not an interface: the logger's `err` serializer must be an indexable object.
export type SerializedError = {
  readonly type: string;
  readonly message: string;
  readonly stack: string;
  /** The driver's error code (a Postgres SQLSTATE), when the error wraps one. */
  readonly code?: string;
  readonly errors?: readonly SerializedError[];
};

// Drizzle appends the bound parameters to the message of a failed query; those hold payload data
// (an Idempotency-Key, a person's name in a description) that must not reach the logs.
const PARAMS_MARKER = '\nparams:';

const withoutParams = (text: string): string => {
  const at = text.indexOf(PARAMS_MARKER);
  if (at === -1) return text;
  const rest = text.slice(at + PARAMS_MARKER.length);
  const nextLine = rest.indexOf('\n');
  // The parameters are the one line after the marker; anything after it is kept.
  return text.slice(0, at) + (nextLine === -1 ? '' : rest.slice(nextLine));
};

const driverCodeOf = (error: Error): string | undefined => {
  const code = (error.cause as { code?: unknown } | undefined)?.code;
  return typeof code === 'string' ? code : undefined;
};

// The `err` serializer of the logger: type, message and stack without the query's parameters, the
// driver's code in place of its cause (whose message and detail can quote a value), and the
// members of an AggregateError the same way.
export function serializeError(error: unknown): SerializedError {
  if (!(error instanceof Error))
    return { type: typeof error, message: 'non-error value thrown', stack: '' };
  const message = withoutParams(error.message);
  const code = driverCodeOf(error);
  const members = error instanceof AggregateError ? error.errors.map(serializeError) : undefined;
  return {
    type: error.name,
    message,
    stack: (error.stack ?? '').replace(error.message, message),
    ...(code ? { code } : {}),
    ...(members ? { errors: members } : {}),
  };
}
