import type { AppConfig } from '../config/config.js';
import { serializeError } from './serialize-error.js';

const REDACTED_HEADERS = [
  'authorization',
  'cookie',
  'set-cookie',
  'x-internal-token',
  'x-mockpay-signature',
  'idempotency-key',
];

export function buildLoggerOptions(config: Pick<AppConfig, 'logLevel'>) {
  return {
    level: config.logLevel,
    serializers: { err: serializeError },
    redact: {
      paths: [
        ...REDACTED_HEADERS.flatMap((header) => [
          `req.headers["${header}"]`,
          `res.headers["${header}"]`,
        ]),
        '*.password',
      ],
      censor: '[redacted]',
    },
  };
}
