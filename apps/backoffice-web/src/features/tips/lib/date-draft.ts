import { isAcceptedDate } from '@/shared/format/dates';

export type DraftAction =
  { readonly kind: 'wait' } | { readonly kind: 'commit'; readonly value: string | undefined };

const WAIT: DraftAction = { kind: 'wait' };

/**
 * What typing in a date input should do to the URL. A half-typed year (`0002-07-12` on the way
 * to 2026) is not a date the api accepts, so it waits; only a complete one, or a cleared field,
 * is committed.
 */
export function draftAction(text: string, committed: string | undefined): DraftAction {
  if (text === '') return committed === undefined ? WAIT : { kind: 'commit', value: undefined };
  if (!isAcceptedDate(text) || text === committed) return WAIT;
  return { kind: 'commit', value: text };
}

/** On blur an unfinished date goes back to the last committed one. */
export function settledDraft(text: string, committed: string | undefined): string {
  return text === '' || isAcceptedDate(text) ? text : (committed ?? '');
}
