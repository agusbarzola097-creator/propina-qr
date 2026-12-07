import { html, type SafeHtml } from '../../../../shared/ui/html.js';
import { brandHeader, pageLayout } from '../../../../shared/ui/page-layout.js';
import type { ViewCheckoutOutput } from '../../domain/use-cases/view-checkout.use-case.js';
import { formatAmount, formatClock } from '../../../../shared/ui/format.js';

const HEADER = brandHeader('MockPay', ['Entorno de prueba']);
const FOOTER = html`<p class="mp-foot">Pago simulado. No se mueve dinero real.</p>`;

// Disabling after a tick keeps the clicked button's value in the submitted form.
const ON_SUBMIT =
  "var b=event.submitter;setTimeout(function(){for(var x of this.querySelectorAll('button')){x.disabled=true}if(b){b.textContent='Procesando\\u2026'}}.bind(this),0)";

const FINAL_COPY = {
  approved: { title: 'Este pago ya fue aprobado', icon: '\u2713', tone: 'ok' },
  rejected: { title: 'Este pago ya fue rechazado', icon: '\u2715', tone: 'no' },
  expired: { title: 'Este pago venció', icon: '\u2013', tone: 'idle' },
} as const;

const page = (title: string, body: SafeHtml) =>
  pageLayout({ title, header: HEADER, body: html`<main class="mp-main">${body}${FOOTER}</main>` });

function pendingView({ payment }: ViewCheckoutOutput): SafeHtml {
  return html`<div class="mp-card">
    <h1 class="mp-sub">Pagás</h1>
    <div class="mp-amt">${formatAmount(payment.amount)} <span>${payment.currency}</span></div>
    <p class="mp-desc">${payment.description}</p>
    <p class="mp-sub small">Vence a las ${formatClock(payment.expiresAt)}</p>
    <form
      class="mp-actions"
      method="post"
      action="/checkout/${payment.id}/confirm"
      onsubmit="${ON_SUBMIT}"
    >
      <button class="mp-btn primary" type="submit" name="action" value="approve">Aprobar</button>
      <button class="mp-btn outline" type="submit" name="action" value="reject">Rechazar</button>
      <button class="mp-btn text" type="submit" name="action" value="leave_pending">
        Dejar pendiente
      </button>
    </form>
  </div>`;
}

function finalView(view: ViewCheckoutOutput, status: keyof typeof FINAL_COPY): SafeHtml {
  const copy = FINAL_COPY[status];
  return html`<div class="mp-card mp-center">
    <div class="mp-circle ${copy.tone}" aria-hidden="true">${copy.icon}</div>
    <h1 class="mp-h">${copy.title}</h1>
    <p class="mp-sub">${view.payment.description}</p>
    <a class="mp-btn primary" href="${view.returnUrl}">Volver al comercio</a>
  </div>`;
}

export function renderCheckoutPage(view: ViewCheckoutOutput): string {
  if (view.status === 'pending') return page('MockPay', pendingView(view));
  return page('MockPay', finalView(view, view.status));
}

export function renderCheckoutError(message: string): string {
  return page(
    'MockPay',
    html`<div class="mp-card mp-center"><h1 class="mp-h">${message}</h1></div>`,
  );
}
