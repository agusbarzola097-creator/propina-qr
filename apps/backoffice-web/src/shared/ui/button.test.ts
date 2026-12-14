import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './button';

type ButtonElement = ReactElement<{ onClick?: unknown; disabled?: boolean }>;

describe('Button', () => {
  it('renders no click handler when none is given, so a Server Component can render it', () => {
    const element = Button({ children: 'Anterior', disabled: true }) as ButtonElement;
    expect(element.type).toBe('button');
    expect(element.props.disabled).toBe(true);
    expect(element.props.onClick).toBeUndefined();
  });

  it('wraps the given handler', () => {
    const onClick = vi.fn();
    const element = Button({ children: 'Guardar', onClick }) as ButtonElement;
    expect(element.props.onClick).toBeTypeOf('function');
  });

  it('keeps a handler while pending, to swallow the click', () => {
    const element = Button({ children: 'Guardar', pending: true }) as ButtonElement;
    expect(element.props.onClick).toBeTypeOf('function');
  });
});
