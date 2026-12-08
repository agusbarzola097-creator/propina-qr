'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { t } from '@/i18n';
import { login } from '../lib/auth.client';
import { describeLoginFailure, validateLogin, type LoginFieldErrors } from '../lib/login-messages';
import { DEFAULT_LANDING_PATH } from '../lib/routes';
import { useCountdown } from './use-countdown';

export function useLoginForm(returnTo: string | undefined) {
  const router = useRouter();
  const countdown = useCountdown();
  const [values, setValues] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || countdown.waiting) return;
    const errors = validateLogin(values.email, values.password);
    setFieldErrors(errors);
    setFormError(undefined);
    if (errors.email || errors.password) return;

    setPending(true);
    try {
      await login({ email: values.email.trim(), password: values.password });
      router.push(returnTo ?? DEFAULT_LANDING_PATH);
      router.refresh();
      // pending stays on until the navigation replaces this screen.
    } catch (error) {
      const failure = describeLoginFailure(error);
      if (failure.kind === 'rate-limited') countdown.start(failure.retryAfterSeconds);
      else setFormError(failure.message);
      if (failure.kind === 'credentials') setValues((current) => ({ ...current, password: '' }));
      setPending(false);
    }
  }

  return {
    ...values,
    setEmail: (email: string) => setValues((current) => ({ ...current, email })),
    setPassword: (password: string) => setValues((current) => ({ ...current, password })),
    fieldErrors,
    alertText: countdown.waiting ? t.auth.tooManyAttempts(countdown.secondsLeft) : formError,
    pending,
    waiting: countdown.waiting,
    submit,
  };
}
