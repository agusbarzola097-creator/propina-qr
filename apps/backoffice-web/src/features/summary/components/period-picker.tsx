'use client';

import { t } from '@/i18n';
import { DateField } from '@/shared/ui/date-field';
import { Select } from '@/shared/ui/select';
import { PRESETS, type DateRange, type PeriodChoice } from '../lib/period';
import { usePeriodPicker } from '../use-period-picker';

interface PeriodPickerProps {
  readonly range: DateRange;
  readonly today: string;
  readonly initialChoice: PeriodChoice;
  readonly description: string;
}

const CHOICES: readonly PeriodChoice[] = [...PRESETS, 'elegir'];

export function PeriodPicker({ description, ...state }: PeriodPickerProps) {
  const picker = usePeriodPicker(state);

  return (
    <div className="mb-6 flex flex-col gap-3">
      <div className="flex flex-col gap-4 md:flex-row md:items-end">
        <div className="md:w-64">
          <Select
            id="period"
            label={t.summary.period}
            value={picker.choice}
            onChange={(event) => picker.choose(event.target.value as PeriodChoice)}
          >
            {CHOICES.map((value) => (
              <option key={value} value={value}>
                {t.summary.presets[value]}
              </option>
            ))}
          </Select>
        </div>
        {picker.choice === 'elegir' ? (
          <>
            <DateField
              id="period-from"
              label={t.summary.from}
              value={picker.draft.from}
              onChange={(event) => picker.changeDate({ from: event.target.value })}
            />
            <DateField
              id="period-to"
              label={t.summary.to}
              min={picker.draft.from}
              value={picker.draft.to}
              onChange={(event) => picker.changeDate({ to: event.target.value })}
              error={picker.reversed ? t.summary.rangeError : undefined}
            />
          </>
        ) : null}
      </div>
      <p className="text-sm text-ink-muted">{description}</p>
    </div>
  );
}
