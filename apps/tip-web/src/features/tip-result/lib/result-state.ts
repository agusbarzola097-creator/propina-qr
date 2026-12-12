import type { TipResult } from '@propina/bff-contract';
import type { TipResultLookup } from './fetch-tip-result';

export type ResultView =
  | { kind: 'loading' }
  | { kind: 'found'; tip: TipResult }
  | { kind: 'not-found' }
  | { kind: 'failed' };

export interface ResultState {
  view: ResultView;
  windowOver: boolean;
  checking: boolean;
  /** Set only by a check that succeeded and found the payment still pending. */
  lastCheckedAt: Date | undefined;
}

export type ResultAction =
  | { type: 'polled'; lookup: TipResultLookup }
  | { type: 'window-over' }
  | { type: 'retried' }
  | { type: 'check-started' }
  | { type: 'check-finished'; lookup: TipResultLookup; at: Date };

export const initialResultState: ResultState = {
  view: { kind: 'loading' },
  windowOver: false,
  checking: false,
  lastCheckedAt: undefined,
};

export function resultReducer(state: ResultState, action: ResultAction): ResultState {
  switch (action.type) {
    case 'polled':
      // A failure before the first answer is shown; one in the middle of polling is ignored.
      if (action.lookup.kind === 'failed' && state.view.kind !== 'loading') return state;
      return { ...state, view: action.lookup };
    case 'window-over':
      return { ...state, windowOver: true };
    case 'retried':
      return { ...state, view: { kind: 'loading' }, windowOver: false, lastCheckedAt: undefined };
    case 'check-started':
      return { ...state, checking: true };
    case 'check-finished': {
      const { lookup, at } = action;
      const stillPending = lookup.kind === 'found' && lookup.tip.status === 'pending';
      return {
        ...state,
        view: lookup,
        checking: false,
        lastCheckedAt: stillPending ? at : state.lastCheckedAt,
      };
    }
  }
}

/** Whether to schedule another check after this answer; `seenTip` is true once one has arrived. */
export function shouldKeepPolling(lookup: TipResultLookup, seenTip: boolean): boolean {
  if (lookup.kind === 'found') return lookup.tip.status === 'pending';
  return lookup.kind === 'failed' && seenTip;
}

/** Changes exactly when the visible title does, so focus moves only for a new title. */
export function resultTitleKey(view: ResultView, windowOver: boolean): string {
  if (view.kind === 'loading') return 'confirming';
  if (view.kind !== 'found') return view.kind;
  if (view.tip.status !== 'pending') return view.tip.status;
  return windowOver ? 'processing' : 'confirming';
}

export function retryHrefOf(view: ResultView, hrefFor: (publicCode: string) => string) {
  return view.kind === 'found' ? hrefFor(view.tip.staff.publicCode) : undefined;
}
