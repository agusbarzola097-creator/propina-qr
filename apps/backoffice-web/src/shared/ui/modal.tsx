'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { isOutsideBox } from './is-outside-rect';

export interface ModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly children: ReactNode;
}

interface ModalBaseProps extends ModalProps {
  readonly dialogClassName: string;
}

/** A native `<dialog>`: it traps focus and closes on Esc by itself. Children mount only while open. */
export function Modal({ open, onClose, title, children, dialogClassName }: ModalBaseProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        const isBackdropOrPadding = event.target === event.currentTarget;
        if (
          isBackdropOrPadding &&
          isOutsideBox(event, event.currentTarget.getBoundingClientRect())
        ) {
          onClose();
        }
      }}
      className={`${dialogClassName} text-ink backdrop:bg-ink/40`}
    >
      {open ? (
        <>
          <h2 id={titleId} className="mb-4 text-xl font-semibold">
            {title}
          </h2>
          {children}
        </>
      ) : null}
    </dialog>
  );
}
