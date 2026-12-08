'use client';

import { DateField } from '@/shared/ui/date-field';
import { useDateDraft } from '../use-date-draft';

interface FilterDateFieldProps {
  readonly id: string;
  readonly label: string;
  readonly value: string | undefined;
  readonly min?: string;
  readonly error?: string;
  readonly onCommit: (value: string | undefined) => void;
}

export function FilterDateField({ id, label, value, min, error, onCommit }: FilterDateFieldProps) {
  const draft = useDateDraft(value, onCommit);
  return (
    <DateField
      id={id}
      label={label}
      min={min}
      value={draft.value}
      onChange={draft.onChange}
      onBlur={draft.onBlur}
      error={error}
    />
  );
}
