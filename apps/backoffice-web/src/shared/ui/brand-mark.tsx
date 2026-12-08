import { t } from '@/i18n';

export function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
      <span className="flex size-6 items-center justify-center rounded-badge bg-brand text-ink">
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          className="size-4"
          focusable="false"
        >
          <path d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm8 0h3v3h-3zm5 0h3v3h-3zm-5 5h3v1h-3zm5-2h3v3h-3z" />
        </svg>
      </span>
      {t.brand}
    </span>
  );
}
