import type { ReactNode, SelectHTMLAttributes } from 'react';
import { controlClasses, describedBy, FieldFrame } from './field-frame';

interface SelectProps extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'id' | 'className' | 'aria-invalid'
> {
  readonly id: string;
  readonly label: string;
  readonly help?: string;
  readonly error?: string;
  readonly children: ReactNode;
}

export function Select({ id, label, help, error, children, ...selectProps }: SelectProps) {
  return (
    <FieldFrame id={id} label={label} help={help} error={error}>
      <select
        {...selectProps}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, help, error)}
        className={controlClasses(Boolean(error))}
      >
        {children}
      </select>
    </FieldFrame>
  );
}
