import type { QrFormat } from '@propina/bff-contract';

export const staffListHref = '/personal';
export const newStaffHref = '/personal/nuevo';
export const staffHref = (id: string) => `/personal/${id}`;
export const editStaffHref = (id: string) => `/personal/${id}/editar`;

/** The bff's QR image, through the same-origin proxy; `download` adds the attachment header. */
export function qrHref(id: string, format: QrFormat, download = false): string {
  const params = new URLSearchParams({ format });
  if (download) params.set('download', 'true');
  return `/api/admin/staff/${encodeURIComponent(id)}/qr?${params.toString()}`;
}
