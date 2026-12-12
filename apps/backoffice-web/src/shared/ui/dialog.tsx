'use client';

import { Modal, type ModalProps } from './modal';

const DIALOG = 'm-auto w-[calc(100%-2.5rem)] max-w-sm rounded-card bg-surface p-6 shadow-sheet';

export function Dialog(props: ModalProps) {
  return <Modal {...props} dialogClassName={DIALOG} />;
}
