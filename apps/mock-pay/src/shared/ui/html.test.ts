import { describe, expect, it } from 'vitest';
import { html } from './html.js';

const compact = (value: { value: string }) => value.value.replace(/\s+/g, '');

describe('html', () => {
  it('escapes interpolated text but keeps nested templates', () => {
    const inner = html`<b>${'<i>'}</b>`;
    expect(compact(html`<p>${'a&"b"'}${inner}</p>`)).toBe(
      '<p>a&amp;&quot;b&quot;<b>&lt;i&gt;</b></p>',
    );
  });

  it('escapes script injection in attributes and text', () => {
    const hostile = '"><script>alert(1)</script>';
    const out = html`<a title="${hostile}">${hostile}</a>`.value;
    expect(out).not.toContain('<script>');
    expect(out).toContain('&lt;script&gt;');
  });

  it('renders lists and skips empty values', () => {
    const items = ['a', 'b'].map((x) => html`<li>${x}</li>`);
    expect(
      compact(
        html`<ul>
          ${items}${null}
        </ul>`,
      ),
    ).toBe('<ul><li>a</li><li>b</li></ul>');
  });
});
