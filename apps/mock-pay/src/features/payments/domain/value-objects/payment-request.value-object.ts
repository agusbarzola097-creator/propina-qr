import { createHash } from 'node:crypto';
import { InvalidRequestError } from '../../../../core/errors/app-error.js';

const ALLOWED_PROTOCOLS: readonly string[] = ['http:', 'https:'];

export interface PaymentRequestData {
  readonly amount: number;
  readonly currency: 'ARS';
  readonly description: string;
  readonly externalReference: string;
  readonly notificationUrl: string;
  readonly returnUrl: string;
}

// `new URL` is the same parser the checkout and the webhook sender use later, so what passes here
// cannot throw there.
function requireHttpUrl(value: string, param: string): string {
  const isHttp = URL.canParse(value) && ALLOWED_PROTOCOLS.includes(new URL(value).protocol);
  if (!isHttp) throw new InvalidRequestError(`${param} must be an http or https URL`, param);
  return value;
}

export class PaymentRequest {
  readonly amount: number;
  readonly currency: 'ARS';
  readonly description: string;
  readonly externalReference: string;
  readonly notificationUrl: string;
  readonly returnUrl: string;

  private constructor(data: PaymentRequestData) {
    this.amount = data.amount;
    this.currency = data.currency;
    this.description = data.description;
    this.externalReference = data.externalReference;
    this.notificationUrl = data.notificationUrl;
    this.returnUrl = data.returnUrl;
  }

  static create(data: PaymentRequestData): PaymentRequest {
    requireHttpUrl(data.notificationUrl, 'notification_url');
    requireHttpUrl(data.returnUrl, 'return_url');
    return new PaymentRequest(data);
  }

  // Fixed field order, so the same request always hashes the same.
  fingerprint(): string {
    const canonical = JSON.stringify([
      this.amount,
      this.currency,
      this.description,
      this.externalReference,
      this.notificationUrl,
      this.returnUrl,
    ]);
    return createHash('sha256').update(canonical).digest('hex');
  }
}
