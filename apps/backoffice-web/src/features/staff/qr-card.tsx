import type { Staff } from '@propina/bff-contract';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { CopyLinkButton } from './copy-link-button';
import { qrHref } from './lib/routes';

export function QrCard({ staff }: { staff: Staff }) {
  const pngVariant = staff.active ? 'primary' : 'secondary';
  return (
    <Card title="QR">
      <div className="flex flex-col items-center gap-4">
        {/* Served by the bff as an image; next/image adds nothing for a same-origin SVG. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={qrHref(staff.id, 'svg')}
          alt={`Código QR de ${staff.displayName}`}
          className="size-50 border border-line bg-white md:size-60"
        />
        <div className="flex w-full flex-col items-center gap-1 text-center">
          <p className="text-sm break-all text-ink-muted">{staff.tipUrl}</p>
          <CopyLinkButton text={staff.tipUrl} />
        </div>
        <div className="flex w-full gap-3 lg:flex-col">
          <Button
            variant={pngVariant}
            href={qrHref(staff.id, 'png', true)}
            download
            className="flex-1"
          >
            Descargar PNG
          </Button>
          <Button
            variant="secondary"
            href={qrHref(staff.id, 'svg', true)}
            download
            className="flex-1"
          >
            Descargar SVG
          </Button>
        </div>
      </div>
    </Card>
  );
}
