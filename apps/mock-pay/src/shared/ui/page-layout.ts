import { html, SafeHtml } from './html.js';

// All the look of mock-pay's pages lives in this file and in each feature's views/ folder.
const STYLES = `
*{box-sizing:border-box;margin:0}
body{background:#F3F4F6;color:#111827;font:15px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.mp-top{height:56px;background:#4338CA;color:#fff;display:flex;align-items:center;gap:12px;padding:0 20px}
.mp-top b,.mp-top h1{font-size:18px;font-weight:700;letter-spacing:-.01em}
.mp-pill{font-size:12px;line-height:16px;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);padding:3px 8px;border-radius:999px}
.mp-main{padding:20px 16px;display:flex;flex-direction:column;gap:16px;max-width:420px;margin:0 auto}
.mp-card{background:#fff;border:1px solid #E5E7EB;border-radius:6px;padding:20px;display:flex;flex-direction:column;gap:6px}
.mp-center{align-items:center;text-align:center;gap:10px;padding:32px 20px}
.mp-sub{color:#4B5563;font:inherit}.mp-sub.small{font-size:13px}
.mp-amt{font-size:34px;line-height:40px;font-weight:700;font-variant-numeric:tabular-nums}
.mp-amt span{font-size:15px;color:#4B5563;font-weight:600}
.mp-desc{font-weight:500;margin-top:6px;overflow-wrap:anywhere}
.mp-actions{display:flex;flex-direction:column;gap:10px;margin-top:16px}
.mp-btn{height:52px;border-radius:6px;display:flex;align-items:center;justify-content:center;gap:8px;font:inherit;font-weight:600;border:1px solid transparent;cursor:pointer;text-decoration:none;width:100%;background:none}
.mp-btn.primary{background:#4338CA;color:#fff}.mp-btn.outline{border-color:#D1D5DB;color:#B91C1C;background:#fff}.mp-btn.text{color:#4338CA}
.mp-btn:disabled{opacity:.45;cursor:default}
.mp-btn:focus-visible{outline:2px solid #111827;outline-offset:2px}
.mp-center .mp-btn{margin-top:8px}
.mp-circle{width:56px;height:56px;border-radius:50%;display:grid;place-items:center;font-size:28px;font-weight:700}
.mp-circle.ok{background:#DCFCE7;color:#15803D}.mp-circle.no{background:#FEE2E2;color:#B91C1C}.mp-circle.idle{background:#E5E7EB;color:#4B5563}
.mp-h{font-size:20px;line-height:28px}
.mp-foot{font-size:13px;color:#6B7280;text-align:center}
`;

export interface PageOptions {
  readonly title: string;
  readonly header: SafeHtml;
  readonly body: SafeHtml;
  readonly extraStyles?: string;
}

export function pageLayout({ title, header, body, extraStyles = '' }: PageOptions): string {
  return html`<!doctype html>
    <html lang="es">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>${title}</title>
        <style>
          ${new SafeHtml(STYLES + extraStyles)}
        </style>
      </head>
      <body>
        ${header} ${body}
      </body>
    </html>`.value;
}

// A page whose own content has no heading of its own makes the brand title its h1.
export const brandHeader = (
  title: string,
  pills: readonly string[],
  { asHeading = false }: { asHeading?: boolean } = {},
): SafeHtml => {
  const pillList = pills.map((pill) => html`<span class="mp-pill">${pill}</span>`);
  return asHeading
    ? html`<header class="mp-top">
        <h1>${title}</h1>
        ${pillList}
      </header>`
    : html`<header class="mp-top"><b>${title}</b>${pillList}</header>`;
};
