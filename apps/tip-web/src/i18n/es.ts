import type { Dictionary } from './dictionary';

export const es: Dictionary = {
  brand: 'Propina QR',
  pageTitle: { tip: 'Dejar una propina · Propina QR', result: 'Resultado del pago · Propina QR' },
  staff: { inRestaurant: (restaurant) => `en ${restaurant}` },
  unavailable: {
    title: 'Este QR no está disponible',
    text: 'Pedí ayuda al personal del local.',
  },
  loadError: {
    title: 'No pudimos cargar la página',
    text: 'Revisá tu conexión y probá de nuevo.',
    retry: 'Reintentar',
  },
  amount: {
    title: '¿Cuánto querés dejar?',
    placeholder: '$0',
    help: (min, max) => `Entre ${min} y ${max}`,
    tooHigh: (max) => `El máximo es ${max}.`,
    tooLow: (min) => `El mínimo es ${min}.`,
    outOfRange: (min, max) => `El monto tiene que estar entre ${min} y ${max}.`,
    suggestedLabel: 'Montos sugeridos',
  },
  message: {
    label: 'Mensaje (opcional)',
    counter: (length, max) => `${length}/${max}`,
  },
  payerName: { label: 'Tu nombre (opcional)' },
  pay: {
    idle: 'Pagar propina',
    withAmount: (amount) => `Pagar propina · ${amount}`,
    pending: 'Preparando el pago…',
    note: 'Vas a pagar en MockPay.',
  },
  payErrors: {
    network: 'No pudimos conectar con el medio de pago. Probá de nuevo en un momento.',
    rateLimited: 'Hiciste muchos intentos seguidos. Esperá un minuto y probá de nuevo.',
    generic: 'No pudimos iniciar el pago. Probá de nuevo.',
  },
  result: {
    forWho: (staff, restaurant) => `Para ${staff} en ${restaurant}`,
    paidAt: (date, time) => `Pagada el ${date} a las ${time}`,
    approved: { title: '¡Gracias por tu propina!' },
    confirming: { title: 'Confirmando tu pago…', text: 'Esto suele tardar unos segundos.' },
    processing: {
      title: 'Tu pago se está procesando',
      text: 'Puede tardar unos minutos. No hace falta que pagues de nuevo.',
      check: 'Consultar de nuevo',
      checking: 'Consultando…',
      stillPending: (time) => `Sigue en proceso. Última consulta: ${time}.`,
    },
    rejected: {
      title: 'El pago no se completó',
      text: 'No se te cobró nada. Podés intentarlo de nuevo.',
      retry: 'Intentar de nuevo',
    },
    expired: {
      title: 'El pago venció',
      text: 'Pasó el tiempo para completarlo y no se te cobró nada.',
    },
    notFound: {
      title: 'No encontramos este pago',
      text: 'Revisá el link o escaneá de nuevo el QR.',
    },
    queryFailed: {
      title: 'No pudimos consultar tu pago',
      text: 'Revisá tu conexión y probá de nuevo.',
      retry: 'Reintentar',
    },
  },
};
