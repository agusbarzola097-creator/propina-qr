import type { Ref } from 'react';
import { t } from '../../../i18n';
import { Button } from '../../../shared/ui/button';
import { CheckIcon, ClockIcon, CrossIcon, OfflineIcon, QrIcon } from '../../../shared/ui/icons';
import { Spinner } from '../../../shared/ui/spinner';
import { StateMessage } from '../../../shared/ui/state-message';
import type { ResultView } from '../lib/result-state';
import { formatBuenosAires } from '../lib/format-date';
import { ResultDetails } from './result-details';

interface ResultStateProps {
  view: ResultView;
  windowOver: boolean;
  checking: boolean;
  lastCheckedAt: Date | undefined;
  retryHref: string | undefined;
  titleRef: Ref<HTMLHeadingElement>;
  onRetry: () => void;
  onCheckAgain: () => void;
}

function retryAction(href: string | undefined) {
  if (!href) return undefined;
  return (
    <Button size="lg" href={href}>
      {t.result.rejected.retry}
    </Button>
  );
}

export function ResultState({
  view,
  windowOver,
  checking,
  lastCheckedAt,
  retryHref,
  titleRef,
  onRetry,
  onCheckAgain,
}: ResultStateProps) {
  const common = { titleRef, fullScreen: true } as const;

  if (view.kind === 'not-found') {
    return (
      <StateMessage
        {...common}
        tone="neutral"
        icon={<QrIcon size={28} />}
        title={t.result.notFound.title}
        text={t.result.notFound.text}
      />
    );
  }
  if (view.kind === 'failed') {
    return (
      <StateMessage
        {...common}
        tone="neutral"
        icon={<OfflineIcon size={28} />}
        title={t.result.queryFailed.title}
        text={t.result.queryFailed.text}
        action={<Button onClick={onRetry}>{t.result.queryFailed.retry}</Button>}
      />
    );
  }
  if (view.kind === 'loading') {
    return (
      <StateMessage
        {...common}
        tone="neutral"
        icon={<Spinner size="screen" />}
        title={t.result.confirming.title}
        text={t.result.confirming.text}
      />
    );
  }

  const { tip } = view;
  const details = <ResultDetails tip={tip} />;
  switch (tip.status) {
    case 'approved':
      return (
        <StateMessage
          {...common}
          tone="success"
          icon={<CheckIcon size={30} />}
          title={t.result.approved.title}
        >
          {details}
        </StateMessage>
      );
    case 'rejected':
      return (
        <StateMessage
          {...common}
          tone="danger"
          icon={<CrossIcon size={30} />}
          title={t.result.rejected.title}
          text={t.result.rejected.text}
          action={retryAction(retryHref)}
        >
          {details}
        </StateMessage>
      );
    case 'expired':
      return (
        <StateMessage
          {...common}
          tone="neutral"
          icon={<ClockIcon size={30} />}
          title={t.result.expired.title}
          text={t.result.expired.text}
          action={retryAction(retryHref)}
        >
          {details}
        </StateMessage>
      );
    case 'pending':
      if (!windowOver) {
        return (
          <StateMessage
            {...common}
            tone="neutral"
            icon={<Spinner size="screen" />}
            title={t.result.confirming.title}
            text={t.result.confirming.text}
          >
            {details}
          </StateMessage>
        );
      }
      return (
        <StateMessage
          {...common}
          tone="neutral"
          icon={<ClockIcon size={30} />}
          title={t.result.processing.title}
          text={t.result.processing.text}
          action={
            <>
              <Button
                size="lg"
                pending={checking}
                pendingLabel={t.result.processing.checking}
                onClick={onCheckAgain}
              >
                {t.result.processing.check}
              </Button>
              {lastCheckedAt ? (
                <p className="text-sm text-ink-subtle">
                  {t.result.processing.stillPending(formatBuenosAires(lastCheckedAt).time)}
                </p>
              ) : null}
            </>
          }
        >
          {details}
        </StateMessage>
      );
  }
}
