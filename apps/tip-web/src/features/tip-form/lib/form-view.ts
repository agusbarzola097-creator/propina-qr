import type { PublicStaff } from '@propina/bff-contract';
import { t } from '../../../i18n';
import { formatArs } from '../../../shared/money/format-ars';
import {
  amountIssue,
  amountToCents,
  formatAmountDigits,
  isPayable,
  isSuggestionMarked,
} from './amount';
import { amountErrorText, submitErrorText } from './amount-feedback';
import type { FormState } from './form-state';

/** Everything the form shows that follows from its state and the staff's amount limits. */
export function deriveFormView(state: FormState, limits: PublicStaff['amount']) {
  const { digits } = state;
  const payable = isPayable(digits, limits);
  const amountCents = amountToCents(digits);
  return {
    submitting: state.phase === 'submitting',
    amountText: formatAmountDigits(digits),
    amountError: amountErrorText(state, limits),
    payable,
    amountCents,
    tooLow: amountIssue(digits, limits) === 'too-low',
    payLabel: payable ? t.pay.withAmount(formatArs(amountCents ?? 0)) : t.pay.idle,
    submitErrorText: submitErrorText(state.submitError),
    isMarked: (suggestedCents: number) => isSuggestionMarked(digits, suggestedCents),
  };
}
