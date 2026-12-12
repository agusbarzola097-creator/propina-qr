'use client';

import { useState } from 'react';

export type AvatarSize = 40 | 56 | 72 | 96;

// Box and initials size per diameter; initials are about 40% of it.
const SIZES: Record<AvatarSize, string> = {
  40: 'size-10 text-base',
  56: 'size-14 text-xl',
  72: 'size-18 text-3xl',
  96: 'size-24 text-4xl',
};

interface AvatarProps {
  readonly initials: string;
  readonly src?: string | null;
  readonly size?: AvatarSize;
  readonly onImageError?: () => void;
}

export function Avatar({ initials, src, size = 40, onImageError }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;

  if (showImage) {
    return (
      // User-provided external URL: next/image would need every host allow-listed.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src ?? undefined}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => {
          setFailedSrc(src ?? null);
          onImageError?.();
        }}
        className={`${SIZES[size]} shrink-0 rounded-full object-cover`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${SIZES[size]} inline-flex shrink-0 items-center justify-center rounded-full bg-brand-tint font-semibold text-brand-ink`}
    >
      {initials}
    </span>
  );
}
