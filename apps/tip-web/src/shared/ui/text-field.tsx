import { useId, type ComponentProps, type ReactNode } from 'react';
import { AlertIcon } from './icons';

const CONTROL_CLASS =
  'w-full rounded-control border border-control bg-surface px-4 text-base text-ink hover:border-ink ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ' +
  'aria-invalid:border-danger';

interface FieldOptions {
  label: string;
  help?: string;
  error?: string;
  /** Shown right-aligned under the control, e.g. `0/140`. */
  counter?: string;
  /** The counter is announced only when it matters (close to the limit). */
  counterLive?: boolean;
}

function FieldFrame({
  id,
  label,
  help,
  error,
  counter,
  counterLive,
  children,
}: FieldOptions & { id: string; children: ReactNode }) {
  const message = error ?? help;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {message || counter ? (
        <div className="mt-2 flex items-start justify-between gap-3 text-sm">
          {message ? (
            <p
              id={`${id}-description`}
              className={`flex gap-1.5 ${error ? 'text-danger-ink' : 'text-ink-subtle'}`}
            >
              {error ? <AlertIcon size={16} /> : null}
              {message}
            </p>
          ) : (
            <span />
          )}
          {counter ? (
            <span
              aria-live={counterLive ? 'polite' : undefined}
              className="ml-auto shrink-0 text-ink-subtle"
            >
              {counter}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

type TextFieldProps = FieldOptions & Omit<ComponentProps<'input'>, keyof FieldOptions>;

export function TextField({ label, help, error, counter, counterLive, ...input }: TextFieldProps) {
  const id = useId();
  const described = (error ?? help) ? `${id}-description` : undefined;
  return (
    <FieldFrame
      id={id}
      label={label}
      help={help}
      error={error}
      counter={counter}
      counterLive={counterLive}
    >
      <input
        {...input}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={described}
        className={`h-control ${CONTROL_CLASS}`}
      />
    </FieldFrame>
  );
}

type TextAreaProps = FieldOptions & Omit<ComponentProps<'textarea'>, keyof FieldOptions>;

export function TextArea({ label, help, error, counter, counterLive, ...textarea }: TextAreaProps) {
  const id = useId();
  const described = (error ?? help) ? `${id}-description` : undefined;
  return (
    <FieldFrame
      id={id}
      label={label}
      help={help}
      error={error}
      counter={counter}
      counterLive={counterLive}
    >
      <textarea
        {...textarea}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={described}
        className={`resize-none py-3 ${CONTROL_CLASS}`}
      />
    </FieldFrame>
  );
}
