import { t } from '../../../i18n';
import { QrIcon } from '../../../shared/ui/icons';
import { StateMessage } from '../../../shared/ui/state-message';

/** Unknown, malformed or inactive QR: all three look the same to the customer. */
export function UnavailableMessage() {
  return (
    <div className="flex flex-1 flex-col justify-center pb-16">
      <StateMessage
        tone="neutral"
        icon={<QrIcon size={28} />}
        title={t.unavailable.title}
        text={t.unavailable.text}
        fullScreen
      />
    </div>
  );
}
