export interface Dictionary {
  brand: string;
  pageTitle: { tip: string; result: string };
  staff: { inRestaurant: (restaurant: string) => string };
  unavailable: { title: string; text: string };
  loadError: { title: string; text: string; retry: string };
  amount: {
    title: string;
    placeholder: string;
    help: (min: string, max: string) => string;
    tooHigh: (max: string) => string;
    tooLow: (min: string) => string;
    outOfRange: (min: string, max: string) => string;
    suggestedLabel: string;
  };
  message: { label: string; counter: (length: number, max: number) => string };
  payerName: { label: string };
  pay: {
    idle: string;
    withAmount: (amount: string) => string;
    pending: string;
    note: string;
  };
  payErrors: { network: string; rateLimited: string; generic: string };
  result: {
    forWho: (staff: string, restaurant: string) => string;
    paidAt: (date: string, time: string) => string;
    approved: { title: string };
    confirming: { title: string; text: string };
    processing: {
      title: string;
      text: string;
      check: string;
      checking: string;
      stillPending: (time: string) => string;
    };
    rejected: { title: string; text: string; retry: string };
    expired: { title: string; text: string };
    notFound: { title: string; text: string };
    queryFailed: { title: string; text: string; retry: string };
  };
}
