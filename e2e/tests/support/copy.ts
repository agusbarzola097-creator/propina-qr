// The Spanish copy the flow reads, copied by hand: tip-web's dictionary is not imported
// because its extensionless imports do not compile under this package's NodeNext. A copy
// change in tip-web's `es.ts`, the mock-pay checkout or the api's tip description means
// updating it here.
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
