'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  checkPeriodDraft,
  presetRange,
  summaryPeriodHref,
  type DateRange,
  type PeriodChoice,
} from './lib/period';

interface PeriodPickerState {
  readonly range: DateRange;
  readonly today: string;
  readonly initialChoice: PeriodChoice;
}

const sameRange = (a: DateRange, b: DateRange) => a.from === b.from && a.to === b.to;

/**
 * The picker keeps its own choice and date text, and navigates only when they make a valid
 * range, so the page doesn't remount (and steal focus) while someone is typing a date.
 */
export function usePeriodPicker({ range, today, initialChoice }: PeriodPickerState) {
  const router = useRouter();
  const [choice, setChoice] = useState(initialChoice);
  const [draft, setDraft] = useState(range);
  const [seen, setSeen] = useState(range);

  // The URL moved on its own (back/forward): follow it. Our own navigation lands on the draft.
  if (!sameRange(seen, range)) {
    setSeen(range);
    if (!sameRange(draft, range)) {
      setDraft(range);
      setChoice(initialChoice);
    }
  }

  const check = checkPeriodDraft(draft.from, draft.to);

  function choose(next: PeriodChoice) {
    setChoice(next);
    if (next === 'elegir') return;
    const preset = presetRange(next, today);
    setDraft(preset);
    router.push(summaryPeriodHref(preset));
  }

  function changeDate(patch: Partial<DateRange>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    const result = checkPeriodDraft(next.from, next.to);
    if (result.kind === 'valid' && !sameRange(result.range, range)) {
      router.push(summaryPeriodHref(result.range));
    }
  }

  return { choice, draft, reversed: check.kind === 'reversed', choose, changeDate };
}
