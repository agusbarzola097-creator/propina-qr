export interface WebhookRequest {
  readonly url: string;
  readonly body: string;
  readonly signature: string;
}

export interface WebhookResponse {
  readonly statusCode?: number;
  readonly error?: string;
}

export interface WebhookSender {
  /** Never throws: a timeout or network failure comes back as `error`. */
  send(request: WebhookRequest): Promise<WebhookResponse>;
}
