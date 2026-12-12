'use client';

import { useState, type ChangeEvent } from 'react';
import { draftAction, settledDraft } from './lib/date-draft';

/**
 * Local text of a date input that reports to the URL only when it is a complete date, so typing
 * a year never navigates with a half-typed one. A change of `committed` from outside (clearing
 * the filters, back/forward) replaces the text.
 */
export function useDateDraft(
  committed: string | undefined,
  onCommit: (value: string | undefined) => void,
) {
  const [text, setText] = useState(committed ?? '');
  const [seen, setSeen] = useState(committed);
  if (seen !== committed) {
    setSeen(committed);
    setText(committed ?? '');
  }

  return {
    value: text,
    onChange(event: ChangeEvent<HTMLInputElement>) {
      const next = event.target.value;
      setText(next);
      const action = draftAction(next, committed);
      if (action.kind === 'commit') onCommit(action.value);
    },
    onBlur() {
      setText(settledDraft(text, committed));
    },
  };
}
