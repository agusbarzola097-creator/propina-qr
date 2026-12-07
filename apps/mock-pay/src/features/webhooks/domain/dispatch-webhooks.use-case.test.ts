import { describe, expect, it } from 'vitest';
import {
  FakeWebhookDeliveryRepository,
  FakeWebhookSender,
} from '../testing/fake-webhook.repository.js';
import { DispatchWebhooksUseCase } from './dispatch-webhooks.use-case.js';
import { verifySignature } from './webhook-signature.value-object.js';

const NOW = new Date('2026-12-07T15:00:00.000Z');
const delivery = (id: string, attempts = 0) => ({
  id,
  attempts,
  body: `{"id":"${id}"}`,
  notificationUrl: `https://receiver.test/${id}`,
});

function setup(
  due: ReturnType<typeof delivery>[],
  responses: { statusCode?: number; error?: string }[],
) {
  const repository = new FakeWebhookDeliveryRepository(due);
  const sender = new FakeWebhookSender(responses);
  const useCase = new DispatchWebhooksUseCase(repository, sender, 'secret', () => NOW);
  return { repository, sender, useCase };
}

describe('DispatchWebhooksUseCase', () => {
  it('sends the stored bytes signed with the secret and settles a 2xx', async () => {
    const { repository, sender, useCase } = setup([delivery('a')], [{ statusCode: 204 }]);

    await expect(useCase.execute()).resolves.toEqual({ attempted: 1, leaseLost: 0 });

    const [request] = sender.sent;
    expect(request?.url).toBe('https://receiver.test/a');
    expect(request?.body).toBe('{"id":"a"}');
    expect(verifySignature('secret', request?.body ?? '', request?.signature ?? '')).toBe(true);
    expect(repository.records.get('a')).toMatchObject({
      status: 'succeeded',
      attempts: 1,
      lastStatusCode: 204,
      nextAttemptAt: null,
    });
  });

  it('schedules a retry after a 500 and records the code', async () => {
    const { repository, useCase } = setup([delivery('a')], [{ statusCode: 500 }]);
    await useCase.execute();
    expect(repository.records.get('a')).toMatchObject({
      status: 'pending',
      attempts: 1,
      lastStatusCode: 500,
      nextAttemptAt: new Date(NOW.getTime() + 10_000),
    });
  });

  it('records a network error and treats a redirect as a failure', async () => {
    const { repository, useCase } = setup(
      [delivery('a'), delivery('b')],
      [{ error: 'timeout' }, { statusCode: 302 }],
    );
    await useCase.execute();
    expect(repository.records.get('a')).toMatchObject({
      lastError: 'timeout',
      lastStatusCode: null,
    });
    expect(repository.records.get('b')).toMatchObject({ status: 'pending', lastStatusCode: 302 });
  });

  it('marks the delivery failed after the fourth failed attempt', async () => {
    const { repository, useCase } = setup([delivery('a', 3)], [{ statusCode: 500 }]);
    await useCase.execute();
    expect(repository.records.get('a')).toMatchObject({
      status: 'failed',
      attempts: 4,
      nextAttemptAt: null,
    });
  });

  it('counts and drops an outcome whose lease was lost', async () => {
    const { repository, useCase } = setup([delivery('a'), delivery('b')], []);
    repository.leaseLost.add('a');

    await expect(useCase.execute()).resolves.toEqual({ attempted: 2, leaseLost: 1 });
    expect(repository.records.has('a')).toBe(false);
    expect(repository.records.has('b')).toBe(true);
  });
});
