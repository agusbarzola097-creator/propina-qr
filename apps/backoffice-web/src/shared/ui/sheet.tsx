'use client';

import { Modal, type ModalProps } from './modal';

const SHEET =
  'fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-sheet bg-surface p-5 shadow-sheet md:p-6';

export function Sheet(props: ModalProps) {
  return <Modal {...props} dialogClassName={SHEET} />;
}
