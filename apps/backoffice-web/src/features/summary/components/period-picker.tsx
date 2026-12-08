'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { DateField } from '@/shared/ui/date-field';
import { Select } from '@/shared/ui/select';
import {
  PRESET_LABEL,
  PRESETS,
  presetRange,
  summaryPeriodHref,
  type DateRange,
  type PeriodChoice,
} from './lib/period';

interface PeriodPickerProps {
  readonly range: DateRange;
  readonly today: string;
  readonly initialChoice: PeriodChoice;
  readonly description: string;
}

const CHOICES: readonly PeriodChoice[] = [...PRESETS, 'elegir'];

export function PeriodPicker({ range, today, initialChoice, description }: PeriodPickerProps) {
  const router = useRouter();
  const [choice, setChoice] = useState(initialChoice);
  const go = (next: DateRange) => router.push(summaryPeriodHref(next));

  function choose(next: PeriodChoice) {
    setChoice(next);
    if (next !== 'elegir') go(presetRange(next, today));
  }

  function changeDate(patch: Partial<DateRange>) {
    const next = { ...range, ...patch };
    if (next.from && next.to && next.from <= next.to) go(next);
  }

  return (
    <div className="mb-6 flex flex-col gap-3">
      <div className="flex flex-col gap-4 md:flex-row md:items-end">
        <div className="md:w-64">
          <Select
            id="period"
            label="Período"
            value={choice}
            onChange={(event) => choose(event.target.value as PeriodChoice)}
          >
            {CHOICES.map((value) => (
              <option key={value} value={value}>
                {PRESET_LABEL[value]}
              </option>
            ))}
          </Select>
        </div>
        {choice === 'elegir' ? (
          <>
            <DateField
              id="period-from"
              label="Desde"
              value={range.from}
              onChange={(event) => changeDate({ from: event.target.value })}
            />
            <DateField
              id="period-to"
              label="Hasta"
              min={range.from}
              value={range.to}
              onChange={(event) => changeDate({ to: event.target.value })}
            />
          </>
        ) : null}
      </div>
      <p className="text-sm text-ink-muted">{description}</p>
    </div>
  );
}
