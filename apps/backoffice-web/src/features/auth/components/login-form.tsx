'use client';

import { useState } from 'react';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import { t } from '@/i18n';
import { useLoginForm } from '../hooks/use-login-form';

export function LoginForm({ returnTo }: { returnTo: string | undefined }) {
  const form = useLoginForm(returnTo);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-5">
      <TextField
        id="email"
        label={t.auth.email}
        type="email"
        autoComplete="username"
        value={form.email}
        onChange={(event) => form.setEmail(event.target.value)}
        error={form.fieldErrors.email}
      />
      <TextField
        id="password"
        label={t.auth.password}
        type={showPassword ? 'text' : 'password'}
        autoComplete="current-password"
        value={form.password}
        onChange={(event) => form.setPassword(event.target.value)}
        error={form.fieldErrors.password}
        endAdornment={
          <Button
            variant="ghost"
            size="sm"
            aria-pressed={showPassword}
            onClick={() => setShowPassword((shown) => !shown)}
          >
            {showPassword ? t.auth.hidePassword : t.auth.showPassword}
          </Button>
        }
      />
      {form.alertText ? (
        <Alert tone="danger" politeness={form.waiting ? 'polite' : 'assertive'}>
          {form.alertText}
        </Alert>
      ) : null}
      <Button
        type="submit"
        size="lg"
        fullWidth
        pending={form.pending}
        pendingLabel={t.auth.submitting}
        disabled={form.waiting}
      >
        {t.auth.submit}
      </Button>
    </form>
  );
}
