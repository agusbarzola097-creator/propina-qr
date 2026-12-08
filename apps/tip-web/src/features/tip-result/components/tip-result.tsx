'use client';

import { useEffect, useRef } from 'react';
import { useTipResult } from '../hooks/use-tip-result';
import { ResultState, resultStateKey } from './result-state';

export function TipResult({ tipId }: { tipId: string }) {
  const { view, windowOver, checking, lastCheckedAt, retry, checkAgain } = useTipResult(tipId);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const stateKey = resultStateKey(view, windowOver);

  // Moves focus to the title when the state changes, but not for the first "confirming" screen.
  const previousKey = useRef('loading');
  useEffect(() => {
    if (previousKey.current !== stateKey) titleRef.current?.focus();
    previousKey.current = stateKey;
  }, [stateKey]);

  return (
    <div aria-live="polite" className="flex flex-1 flex-col justify-center pb-16">
      <ResultState
        view={view}
        windowOver={windowOver}
        checking={checking}
        lastCheckedAt={lastCheckedAt}
        titleRef={titleRef}
        onRetry={retry}
        onCheckAgain={() => void checkAgain()}
      />
    </div>
  );
}
