// The Spanish copy the flow reads, from docs/design/spec.md. tip-web's dictionary is not
// imported: its extensionless imports do not compile under this package's NodeNext.
export const copy = {
  suggestedAmounts: 'Montos sugeridos',
  messageLabel: 'Mensaje (opcional)',
  payWithAmount: (amount: string) => `Pagar propina · ${amount}`,
  approveInMockPay: 'Aprobar',
  checkoutDescription: (staff: string, restaurant: string) =>
    `Propina para ${staff} en ${restaurant}`,
  approvedTitle: '¡Gracias por tu propina!',
  resultRecipient: (staff: string, restaurant: string) => `Para ${staff} en ${restaurant}`,
};
