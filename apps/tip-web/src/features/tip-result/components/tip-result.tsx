'use client';

import { useEffect, useRef } from 'react';
import { useTipResult } from '../use-tip-result';
import { resultTitleKey } from '../lib/result-state';
import { ResultState } from './result-state';

export function TipResult({ tipId }: { tipId: string }) {
  const { view, windowOver, checking, lastCheckedAt, retryHref, retry, checkAgain } =
    useTipResult(tipId);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleKey = resultTitleKey(view, windowOver);

  // Focus follows the title, but only when the visible title changes: loading and a first
  // "pending" answer show the same one, and the initial screen keeps the browser's focus.
  const previousKey = useRef(titleKey);
  useEffect(() => {
    if (previousKey.current !== titleKey) titleRef.current?.focus();
    previousKey.current = titleKey;
  }, [titleKey]);

  return (
    <div aria-live="polite" className="flex flex-1 flex-col justify-center pb-16">
      <ResultState
        view={view}
        windowOver={windowOver}
        checking={checking}
        lastCheckedAt={lastCheckedAt}
        retryHref={retryHref}
        titleRef={titleRef}
        onRetry={retry}
        onCheckAgain={() => void checkAgain()}
      />
    </div>
  );
}
