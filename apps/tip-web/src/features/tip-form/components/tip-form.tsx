'use client';

import type { PublicStaff } from '@propina/bff-contract';
import { t } from '../../../i18n';
import { ActionBar } from '../../../shared/ui/action-bar';
import { Alert } from '../../../shared/ui/alert';
import { Button } from '../../../shared/ui/button';
import { TextArea, TextField } from '../../../shared/ui/text-field';
import { MESSAGE_MAX_LENGTH, PAYER_NAME_MAX_LENGTH, useTipForm } from '../hooks/use-tip-form';
import { AmountSection } from './amount-section';
import { StaffHeader } from './staff-header';
import { UnavailableMessage } from './unavailable-message';

// The counter is announced only when the limit is near.
const COUNTER_ANNOUNCE_FROM = 120;

export function TipForm({ staff }: { staff: PublicStaff }) {
  const form = useTipForm(staff);
  if (form.phase === 'not-available') return <UnavailableMessage />;

  return (
    <form onSubmit={form.submit} noValidate className="flex flex-1 flex-col">
      <StaffHeader staff={staff} />
      <div
        className={`flex flex-col gap-5 pb-6 ${form.submitting ? 'opacity-70' : ''}`}
        aria-busy={form.submitting || undefined}
      >
        <AmountSection
          amount={staff.amount}
          inputRef={form.amountRef}
          text={form.amountText}
          error={form.amountError}
          readOnly={form.submitting}
          isMarked={form.isMarked}
          onChange={form.changeAmount}
          onBlur={form.leaveAmount}
          onPick={form.pickSuggestion}
        />
        <TextArea
          label={t.message.label}
          rows={3}
          maxLength={MESSAGE_MAX_LENGTH}
          value={form.message}
          readOnly={form.submitting}
          counter={t.message.counter(form.message.length, MESSAGE_MAX_LENGTH)}
          counterLive={form.message.length > COUNTER_ANNOUNCE_FROM}
          onChange={(event) => form.changeMessage(event.target.value)}
        />
        <TextField
          label={t.payerName.label}
          maxLength={PAYER_NAME_MAX_LENGTH}
          autoComplete="given-name"
          value={form.payerName}
          readOnly={form.submitting}
          onChange={(event) => form.changePayerName(event.target.value)}
        />
      </div>
      <ActionBar>
        {form.submitErrorText ? <Alert tone="danger">{form.submitErrorText}</Alert> : null}
        <Button
          type="submit"
          size="lg"
          fullWidth
          aria-disabled={!form.payable || undefined}
          pending={form.submitting}
          pendingLabel={t.pay.pending}
        >
          {form.payLabel}
        </Button>
        <p className="-mt-1 text-center text-sm text-ink-subtle">{t.pay.note}</p>
      </ActionBar>
    </form>
  );
}
