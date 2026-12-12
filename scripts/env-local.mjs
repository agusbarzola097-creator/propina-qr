// Writes .env with a random value for every secret key in .env.example that has none yet.
// Values already in .env are kept, and so are keys added by hand (test modes, overrides),
// so running it twice changes nothing.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const EXAMPLE = new URL('../.env.example', import.meta.url);
const TARGET = new URL('../.env', import.meta.url);
const STAYS_EMPTY = new Set(['MOCKPAY_PANEL_PASSWORD']);
const SECRET_BYTES = 32;

const parseEntries = (text) =>
  text
    .split(/\r?\n/)
    .filter((line) => /^[A-Z][A-Z0-9_]*=/.test(line))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)]);

const existing = new Map(existsSync(TARGET) ? parseEntries(readFileSync(TARGET, 'utf8')) : []);
const generated = [];

const exampleEntries = parseEntries(readFileSync(EXAMPLE, 'utf8'));
const exampleKeys = new Set(exampleEntries.map(([key]) => key));
const lines = exampleEntries.map(([key]) => {
  let value = existing.get(key) ?? '';
  if (!value && !STAYS_EMPTY.has(key)) {
    value = randomBytes(SECRET_BYTES).toString('base64url');
    generated.push(key);
  }
  return `${key}=${value}`;
});

const extraLines = [...existing]
  .filter(([key]) => !exampleKeys.has(key))
  .map(([key, value]) => `${key}=${value}`);

writeFileSync(TARGET, `${[...lines, ...extraLines].join('\n')}\n`, { mode: 0o600 });
process.stdout.write(
  generated.length
    ? `.env: generated ${generated.join(', ')}\n`
    : '.env already has every secret; nothing changed\n',
);
