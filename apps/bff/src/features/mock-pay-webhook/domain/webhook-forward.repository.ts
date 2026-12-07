export interface WebhookForwardRequest {
  readonly body: Buffer;
  readonly contentType: string;
  readonly signature: string | undefined;
}

/** What the api answered, status and bytes untouched, so mock-pay's retries follow the real answer. */
export interface WebhookForwardResponse {
  readonly status: number;
  readonly contentType: string | undefined;
  readonly body: Buffer;
}

export interface WebhookForwardRepository {
  forward(request: WebhookForwardRequest): Promise<WebhookForwardResponse>;
}
