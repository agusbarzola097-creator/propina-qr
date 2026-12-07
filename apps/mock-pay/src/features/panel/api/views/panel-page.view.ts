import { html } from '../../../../shared/ui/html.js';
import { brandHeader, pageLayout } from '../../../../shared/ui/page-layout.js';
import { formatAmount } from '../../../../shared/ui/format.js';
import type { PanelDelivery, PanelPayment } from '../../domain/panel.repository.js';

export interface PanelModes {
  readonly webhookDuplicate: boolean;
  readonly webhookDelaySeconds: number;
}

const STYLES = `
.pn-body{padding:24px;overflow-x:auto;font-size:13px}
.pn-body h2{font-size:16px;margin:8px 0 10px}
.pn-t{width:100%;border-collapse:collapse;background:#fff;border:1px solid #E5E7EB;margin-bottom:24px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:12px}
.pn-t th{text-align:left;background:#F9FAFB;font-family:ui-sans-serif,system-ui,sans-serif;font-weight:600;color:#4B5563;padding:8px 10px;border-bottom:1px solid #E5E7EB;white-space:nowrap}
.pn-t td{height:36px;padding:0 10px;border-bottom:1px solid #F3F4F6;white-space:nowrap}
.pn-st{font-weight:700}.pn-st.succeeded,.pn-st.approved{color:#15803D}.pn-st.failed,.pn-st.rejected{color:#B91C1C}.pn-st.pending,.pn-st.expired{color:#4B5563}
`;

const dash = '\u2014';
const time = (date: Date | null) => (date ? date.toISOString() : dash);
const status = (value: string) => html`<span class="pn-st ${value}">${value}</span>`;

const paymentRow = (p: PanelPayment) =>
  html`<tr>
    <td>${p.id}</td>
    <td>${time(p.createdAt)}</td>
    <td>${formatAmount(p.amount)}</td>
    <td>${p.currency}</td>
    <td>${status(p.status)}</td>
    <td>${p.externalReference}</td>
    <td>${time(p.expiresAt)}</td>
  </tr>`;

const deliveryRow = (d: PanelDelivery) =>
  html`<tr>
    <td>${d.eventId}</td>
    <td>${d.paymentId}</td>
    <td>${status(d.notifiedStatus)}</td>
    <td>${status(d.status)}</td>
    <td>${d.attempts}</td>
    <td>${d.lastResult ?? dash}</td>
    <td>${time(d.lastAttemptAt)}</td>
    <td>${time(d.nextAttemptAt)}</td>
  </tr>`;

const headRow = (columns: readonly string[]) =>
  html`<tr>
    ${columns.map((column) => html`<th scope="col">${column}</th>`)}
  </tr>`;

export function renderPanelPage(
  payments: readonly PanelPayment[],
  deliveries: readonly PanelDelivery[],
  modes: PanelModes,
): string {
  const header = brandHeader(
    'MockPay \u00b7 Panel',
    [
      `Webhook duplicado: ${modes.webhookDuplicate ? 'sí' : 'no'}`,
      `Demora: ${modes.webhookDelaySeconds} s`,
    ],
    { asHeading: true },
  );
  const body = html`<div class="pn-body">
    <h2>Pagos</h2>
    <table class="pn-t">
      <thead>
        ${headRow(['Id', 'Creado', 'Monto', 'Moneda', 'Estado', 'external_reference', 'Vence'])}
      </thead>
      <tbody>
        ${payments.map(paymentRow)}
      </tbody>
    </table>
    <h2>Webhooks enviados</h2>
    <table class="pn-t">
      <thead>
        ${headRow(['Evento', 'Pago', 'Estado notificado', 'Entrega', 'Intentos', 'Último resultado', 'Último intento', 'Próximo intento'])}
      </thead>
      <tbody>
        ${deliveries.map(deliveryRow)}
      </tbody>
    </table>
  </div>`;
  return pageLayout({
    title: 'MockPay \u00b7 Panel',
    header,
    body,
    extraStyles: STYLES,
  });
}
