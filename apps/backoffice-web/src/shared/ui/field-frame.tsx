import type { ReactNode } from 'react';
import { AlertIcon } from './icons';

export const messageId = (fieldId: string) => `${fieldId}-message`;

export function controlClasses(invalid: boolean): string {
  const border = invalid ? 'border-danger' : 'border-control hover:border-ink';
  return `h-control w-full rounded-control border bg-surface px-4 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${border}`;
}

export interface FieldFrameProps {
  readonly id: string;
  readonly label: string;
  readonly help?: string;
  readonly error?: string;
  readonly children: ReactNode;
}

/** Label, control slot and the help-or-error line shared by every field primitive. */
export function FieldFrame({ id, label, help, error, children }: FieldFrameProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p id={messageId(id)} className="mt-2 flex items-start gap-1 text-sm text-danger-ink">
          <AlertIcon className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : help ? (
        <p id={messageId(id)} className="mt-2 text-sm text-ink-subtle">
          {help}
        </p>
      ) : null}
    </div>
  );
}

export function describedBy(id: string, help?: string, error?: string): string | undefined {
  return error || help ? messageId(id) : undefined;
}
