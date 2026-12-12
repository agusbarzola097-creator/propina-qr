import { describe, expect, it } from 'vitest';
import { t } from '@/i18n';
import { BffError } from '@/shared/bff/error';
import { describeLoginFailure, validateLogin } from './login-messages';

describe('validateLogin', () => {
  it('asks for both fields when empty', () => {
    expect(validateLogin('', '')).toEqual({
      email: 'Ingresá tu email.',
      password: 'Ingresá tu contraseña.',
    });
  });

  it('treats a blank email as empty but keeps spaces in a password', () => {
    expect(validateLogin('   ', ' ')).toEqual({ email: 'Ingresá tu email.' });
  });

  it('passes a filled form', () => {
    expect(validateLogin('admin@example.com', 'secret')).toEqual({});
  });
});

describe('describeLoginFailure', () => {
  it('maps INVALID_CREDENTIALS to the credentials message', () => {
    const failure = describeLoginFailure(new BffError(401, 'INVALID_CREDENTIALS'));
    expect(failure).toEqual({ kind: 'credentials', message: t.auth.invalidCredentials });
  });

  it('maps 429 to the seconds from Retry-After', () => {
    const failure = describeLoginFailure(
      new BffError(429, 'RATE_LIMITED', { retryAfterSeconds: 42 }),
    );
    expect(failure).toEqual({ kind: 'rate-limited', retryAfterSeconds: 42 });
  });

  it('falls back to a minute when Retry-After is missing', () => {
    const failure = describeLoginFailure(new BffError(429, 'RATE_LIMITED'));
    expect(failure).toEqual({ kind: 'rate-limited', retryAfterSeconds: 60 });
  });

  it('treats anything else as unavailable', () => {
    expect(describeLoginFailure(new BffError(502, 'UPSTREAM_UNAVAILABLE'))).toEqual({
      kind: 'unavailable',
      message: t.auth.loginUnavailable,
    });
    expect(describeLoginFailure(new Error('boom')).kind).toBe('unavailable');
  });
});

describe('tooManyAttempts copy', () => {
  it('writes the seconds, singular for one', () => {
    expect(t.auth.tooManyAttempts(30)).toBe(
      'Hiciste muchos intentos. Probá de nuevo en 30 segundos.',
    );
    expect(t.auth.tooManyAttempts(1)).toBe('Hiciste muchos intentos. Probá de nuevo en 1 segundo.');
  });
});
