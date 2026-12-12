import { expect, test } from '@playwright/test';
import { SEED_RESTAURANTS } from '../../apps/api/src/features/restaurants/domain/seed-restaurants.reference.js';
import { SEED_STAFF } from '../../apps/api/src/features/staff/domain/seed-staff.reference.js';
import { copy } from './support/copy.js';

const MESSAGE = 'Excelente atención, gracias';
const MOCK_PAY_URL = process.env.MOCK_PAY_URL ?? 'http://localhost:8082';

const staff = SEED_STAFF[0];
const restaurant = SEED_RESTAURANTS.find((candidate) => candidate.id === staff?.restaurantId);
if (!staff || !restaurant) throw new Error('the seed has no staff member to tip');

test('a tip paid and approved in MockPay shows as approved in tip-web', async ({
  page,
}, testInfo) => {
  await page.goto(`/t/${staff.publicCode}`);
  await expect(page.getByRole('heading', { level: 1, name: staff.displayName })).toBeVisible();

  if (testInfo.project.name === 'mobile') {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, 'the form must not scroll horizontally at 390 px').toBeLessThanOrEqual(0);
  }

  const suggestion = page
    .getByRole('group', { name: copy.suggestedAmounts })
    .getByRole('button')
    .first();
  const amount = (await suggestion.textContent())?.trim() ?? '';
  await suggestion.click();
  await expect(suggestion).toHaveAttribute('aria-pressed', 'true');

  await page.getByLabel(copy.messageLabel).fill(MESSAGE);
  await page.getByRole('button', { name: copy.payWithAmount(amount) }).click();

  await page.waitForURL(`${MOCK_PAY_URL}/checkout/**`, { waitUntil: 'commit' });
  await expect(
    page.getByText(copy.checkoutDescription(staff.displayName, restaurant.name)),
  ).toBeVisible();
  await page.getByRole('button', { name: copy.approveInMockPay }).click();

  await page.waitForURL('**/resultado/**', { waitUntil: 'commit' });
  await expect(page.getByRole('heading', { name: copy.approvedTitle })).toBeVisible({
    timeout: 30_000,
  });
  await expect(
    page.getByText(copy.resultRecipient(staff.displayName, restaurant.name)),
  ).toBeVisible();
  await expect(page.getByText(amount, { exact: true })).toBeVisible();
});
