import { t } from '../../i18n';
import { QrIcon } from './icons';

export function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold">
      <span className="grid size-6 place-items-center rounded-badge bg-brand text-ink">
        <QrIcon size={16} />
      </span>
      {t.brand}
    </span>
  );
}
