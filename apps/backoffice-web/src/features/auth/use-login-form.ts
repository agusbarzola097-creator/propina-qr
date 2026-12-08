'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { DEFAULT_LANDING_PATH } from './lib/routes';
import { login } from './lib/auth.client';
import {
  describeLoginFailure,
  tooManyAttempts,
  validateLogin,
  type LoginFieldErrors,
} from './lib/login-messages';

const TICK_MS = 1000;

export function useLoginForm(returnTo: string | undefined) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [retryUntil, setRetryUntil] = useState<number>();
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (retryUntil === undefined) return;
    const tick = () => {
      const left = Math.ceil((retryUntil - Date.now()) / TICK_MS);
      setSecondsLeft(Math.max(left, 0));
      if (left <= 0) {
        setRetryUntil(undefined);
        setFormError(undefined);
      }
    };
    tick();
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, [retryUntil]);

  const waiting = retryUntil !== undefined;
  const alertText = waiting ? tooManyAttempts(secondsLeft) : formError;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || waiting) return;
    const errors = validateLogin(email, password);
    setFieldErrors(errors);
    setFormError(undefined);
    if (errors.email || errors.password) return;

    setPending(true);
    try {
      await login({ email: email.trim(), password });
      router.push(returnTo ?? DEFAULT_LANDING_PATH);
      router.refresh();
      // pending stays on until the navigation replaces this screen.
    } catch (error) {
      const failure = describeLoginFailure(error);
      if (failure.kind === 'rate-limited') {
        setRetryUntil(Date.now() + failure.retryAfterSeconds * TICK_MS);
      } else {
        setFormError(failure.message);
      }
      if (failure.kind === 'credentials') setPassword('');
      setPending(false);
    }
  }

  return {
    email,
    password,
    setEmail,
    setPassword,
    fieldErrors,
    alertText,
    pending,
    waiting,
    submit,
  };
}
