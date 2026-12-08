'use client';

import type { PublicStaff } from '@propina/bff-contract';
import { useId, type RefObject } from 'react';
import { t } from '../../../i18n';
import { formatArs } from '../../../shared/money/format-ars';
import { AmountInput } from '../../../shared/ui/amount-input';
import { AmountPill, AmountPillGroup } from '../../../shared/ui/amount-pill';
import { AlertIcon } from '../../../shared/ui/icons';

interface AmountSectionProps {
  amount: PublicStaff['amount'];
  inputRef: RefObject<HTMLInputElement | null>;
  text: string;
  error: string | undefined;
  readOnly: boolean;
  isMarked: (cents: number) => boolean;
  onChange: (raw: string) => void;
  onBlur: () => void;
  onPick: (cents: number) => void;
}

export function AmountSection({
  amount,
  inputRef,
  text,
  error,
  readOnly,
  isMarked,
  onChange,
  onBlur,
  onPick,
}: AmountSectionProps) {
  const id = useId();
  const descriptionId = `${id}-description`;
  return (
    <section className="flex flex-col items-center gap-2">
      <h2 className="mb-1 text-center text-lg font-semibold">
        <label htmlFor={id}>{t.amount.title}</label>
      </h2>
      <AmountInput
        ref={inputRef}
        id={id}
        value={text}
        placeholder={t.amount.placeholder}
        readOnly={readOnly}
        aria-invalid={error ? true : undefined}
        aria-describedby={descriptionId}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        onFocus={(event) => event.currentTarget.select()}
      />
      {error ? (
        <p
          id={descriptionId}
          role="alert"
          className="flex items-center gap-1.5 text-center text-sm text-danger-ink"
        >
          <AlertIcon size={16} />
          {error}
        </p>
      ) : (
        <p id={descriptionId} className="text-center text-sm text-ink-subtle">
          {t.amount.help(formatArs(amount.minCents), formatArs(amount.maxCents))}
        </p>
      )}
      {amount.suggestedCents.length > 0 ? (
        <AmountPillGroup label={t.amount.suggestedLabel}>
          {amount.suggestedCents.map((cents) => (
            <AmountPill
              key={cents}
              pressed={isMarked(cents)}
              aria-disabled={readOnly || undefined}
              onClick={(event) => {
                event.currentTarget.focus();
                if (!readOnly) onPick(cents);
              }}
            >
              {formatArs(cents)}
            </AmountPill>
          ))}
        </AmountPillGroup>
      ) : null}
    </section>
  );
}
