'use client';

import { useState } from 'react';

// Initials are 40% of the diameter, written in spacing units so no pixel value appears here.
const SIZE_CLASS = {
  40: 'size-10 text-[calc(var(--spacing)*4)]',
  56: 'size-14 text-[calc(var(--spacing)*5.6)]',
  72: 'size-18 text-[calc(var(--spacing)*7.2)]',
  96: 'size-24 text-[calc(var(--spacing)*9.6)]',
} as const;

const MD_SIZE_CLASS = {
  40: 'md:size-10 md:text-[calc(var(--spacing)*4)]',
  56: 'md:size-14 md:text-[calc(var(--spacing)*5.6)]',
  72: 'md:size-18 md:text-[calc(var(--spacing)*7.2)]',
  96: 'md:size-24 md:text-[calc(var(--spacing)*9.6)]',
} as const;

type AvatarSize = keyof typeof SIZE_CLASS;

interface AvatarProps {
  initials: string;
  imageUrl: string | null;
  size: AvatarSize;
  /** A different size from the `md` breakpoint up. */
  mdSize?: AvatarSize;
}

/** The name is always printed beside it, so the image has no text alternative of its own. */
export function Avatar({ initials, imageUrl, size, mdSize }: AvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = imageUrl !== null && imageUrl !== failedUrl;
  const sizeClass = `${SIZE_CLASS[size]} ${mdSize ? MD_SIZE_CLASS[mdSize] : ''}`;

  if (showImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- the admin pastes any https image URL, so next/image cannot whitelist it
      <img
        src={imageUrl}
        alt=""
        // A load that failed before hydration never fires `onError`: check the finished image.
        ref={(img) => {
          if (img?.complete && img.naturalWidth === 0) setFailedUrl(imageUrl);
        }}
        onError={() => setFailedUrl(imageUrl)}
        className={`${sizeClass} shrink-0 rounded-full object-cover`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} inline-grid shrink-0 place-items-center rounded-full bg-brand-tint font-semibold text-brand-ink`}
    >
      {initials}
    </span>
  );
}
