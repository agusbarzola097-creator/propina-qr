import type { InputHTMLAttributes, ReactNode, Ref } from 'react';
import { controlClasses, describedBy, FieldFrame } from './field-frame';

interface TextFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'id' | 'className' | 'aria-invalid'
> {
  readonly id: string;
  readonly label: string;
  readonly help?: string;
  readonly error?: string;
  /** A control that sits inside the field, at its right edge (e.g. show/hide password). */
  readonly endAdornment?: ReactNode;
  readonly ref?: Ref<HTMLInputElement>;
}

export function TextField({
  id,
  label,
  help,
  error,
  endAdornment,
  ref,
  ...inputProps
}: TextFieldProps) {
  return (
    <FieldFrame id={id} label={label} help={help} error={error}>
      <div className="relative">
        <input
          {...inputProps}
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, help, error)}
          className={`${controlClasses(Boolean(error))} ${endAdornment ? 'pr-24' : ''}`}
        />
        {endAdornment ? (
          <div className="absolute inset-y-0 right-1 flex items-center">{endAdornment}</div>
        ) : null}
      </div>
    </FieldFrame>
  );
}
