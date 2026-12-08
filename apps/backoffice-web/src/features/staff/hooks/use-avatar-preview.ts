'use client';

import { useEffect, useState } from 'react';
import { isValidAvatarUrl } from '../lib/staff-form';

const PREVIEW_DELAY_MS = 600;

/**
 * The photo URL as it is previewed: it settles after typing pauses (or on `settleNow`, for blur),
 * so each keystroke doesn't send a request for a half-typed address to a third-party host.
 */
export function useAvatarPreview(avatarUrl: string) {
  const typed = avatarUrl.trim();
  const [settled, setSettled] = useState(typed);
  const [failedImage, setFailedImage] = useState<string>();

  useEffect(() => {
    const timer = setTimeout(() => setSettled(typed), PREVIEW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [typed]);

  const previewUrl = isValidAvatarUrl(settled) ? settled : undefined;
  return {
    previewUrl,
    imageFailed: previewUrl !== undefined && failedImage === previewUrl,
    reportImageFailure: () => setFailedImage(previewUrl),
    settleNow: () => setSettled(typed),
  };
}
