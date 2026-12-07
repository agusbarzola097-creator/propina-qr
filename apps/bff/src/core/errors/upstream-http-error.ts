/** The api answered with a non-2xx status; the central handler decides what the client sees. */
export class UpstreamHttpError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`Upstream responded ${status}`);
    this.name = 'UpstreamHttpError';
  }
}
