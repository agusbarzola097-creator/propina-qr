import type { ComponentProps } from 'react';

const BASE_CLASS =
  'h-amount-h w-full min-w-amount-w max-w-full field-sizing-content supports-[field-sizing:content]:w-auto ' +
  'border-0 border-b-2 border-control bg-transparent px-4 text-center text-amount-lg text-ink tabular-nums ' +
  'placeholder:text-control hover:border-ink focus-visible:border-ink focus-visible:outline-none ' +
  'aria-invalid:border-danger';

type AmountInputProps = Omit<ComponentProps<'input'>, 'type' | 'inputMode' | 'autoComplete'>;

/** The typed amount. The caller owns the (already formatted) value and labels it with a
 *  `<label htmlFor>` pointing at `id`; the underline plus the caret are its focus indicator. */
export function AmountInput(props: AmountInputProps) {
  return (
    <input {...props} type="text" inputMode="numeric" autoComplete="off" className={BASE_CLASS} />
  );
}
