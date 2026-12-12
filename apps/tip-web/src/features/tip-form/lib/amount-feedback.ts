import type { PublicStaff } from '@propina/bff-contract';
import { t } from '../../../i18n';
import { formatArs } from '../../../shared/money/format-ars';
import { amountIssue } from './amount';
import type { FormState, SubmitError } from './form-state';

/** The error under the amount, or undefined. "Too low" waits for a blur or a tap on Pagar. */
export function amountErrorText(
  state: Pick<FormState, 'digits' | 'minChecked' | 'serverRejectedAmount'>,
  limits: PublicStaff['amount'],
): string | undefined {
  const minText = formatArs(limits.minCents);
  const maxText = formatArs(limits.maxCents);
  if (state.serverRejectedAmount) return t.amount.outOfRange(minText, maxText);
  const issue = amountIssue(state.digits, limits);
  if (issue === 'too-high') return t.amount.tooHigh(maxText);
  if (issue === 'too-low' && state.minChecked) return t.amount.tooLow(minText);
  return undefined;
}

export function submitErrorText(error: SubmitError | undefined): string | undefined {
  if (error === undefined) return undefined;
  return {
    network: t.payErrors.network,
    'rate-limited': t.payErrors.rateLimited,
    refused: t.payErrors.generic,
  }[error];
}
