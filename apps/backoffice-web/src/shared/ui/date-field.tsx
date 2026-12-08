import type { InputHTMLAttributes } from 'react';
import { controlClasses, describedBy, FieldFrame } from './field-frame';

interface DateFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'className' | 'type' | 'aria-invalid'
> {
  readonly id: string;
  readonly label: string;
  readonly help?: string;
  readonly error?: string;
}

export function DateField({ id, label, help, error, ...inputProps }: DateFieldProps) {
  return (
    <FieldFrame id={id} label={label} help={help} error={error}>
      <input
        {...inputProps}
        type="date"
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, help, error)}
        className={controlClasses(Boolean(error))}
      />
    </FieldFrame>
  );
}
