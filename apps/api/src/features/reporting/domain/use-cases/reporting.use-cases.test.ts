import { describe, expect, it } from 'vitest';
import { FakeSummaryRepository } from '../../testing/fake-summary.repository.js';
import { FakeTipListingRepository } from '../../testing/fake-tip-listing.repository.js';
import { GetSummaryUseCase } from './get-summary.use-case.js';
import { ListTipsUseCase } from './list-tips.use-case.js';

describe('ListTipsUseCase', () => {
  it('passes the filters through and echoes the pagination', async () => {
    const tips = new FakeTipListingRepository();
    const output = await new ListTipsUseCase(tips).execute({
      status: 'approved',
      from: '2026-12-01',
      page: 3,
      pageSize: 10,
    });
    expect(tips.queries[0]).toMatchObject({ status: 'approved', from: '2026-12-01', page: 3 });
    expect(output).toEqual({ items: [], page: 3, pageSize: 10, total: 0 });
  });

  it('rejects an inverted date range before touching the repository', async () => {
    const tips = new FakeTipListingRepository();
    await expect(
      new ListTipsUseCase(tips).execute({
        from: '2026-12-31',
        to: '2026-12-01',
        page: 1,
        pageSize: 20,
      }),
    ).rejects.toMatchObject({ code: 'INVALID_DATE_RANGE' });
    expect(tips.queries).toHaveLength(0);
  });
});

describe('GetSummaryUseCase', () => {
  const empty = { restaurantTotals: [], staffTotals: [], activeStaff: [] };

  it('asks the repository for the period and builds the summary', async () => {
    const summaries = new FakeSummaryRepository(empty);
    const { summary } = await new GetSummaryUseCase(summaries).execute({
      from: '2026-12-01',
      to: '2026-12-31',
    });
    expect(summaries.requestedRanges).toEqual([{ from: '2026-12-01', to: '2026-12-31' }]);
    expect(summary).toMatchObject({ from: '2026-12-01', to: '2026-12-31', totalCents: 0 });
  });

  it('rejects an inverted range with INVALID_DATE_RANGE', async () => {
    const summaries = new FakeSummaryRepository(empty);
    await expect(
      new GetSummaryUseCase(summaries).execute({ from: '2026-12-31', to: '2026-12-01' }),
    ).rejects.toMatchObject({ code: 'INVALID_DATE_RANGE', statusCode: 422 });
    expect(summaries.requestedRanges).toHaveLength(0);
  });
});
