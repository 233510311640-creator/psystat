import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import {
  configureReliabilityFixture,
  expectNoPageOverflow,
  openReliability,
} from './helpers/workflow';

const expectedFakeWorkbookReport = 'The 3-item scale demonstrated a Cronbach’s alpha of α = .93 based on 12 complete responses. Corrected item-total correlations ranged from .82 to .92. 2 participants were excluded from the reliability analysis because of incomplete item responses. This coefficient summarizes internal consistency for this dataset. Reliability should be interpreted alongside item content, dimensionality, sample characteristics, and study design.';

test('complete scoring workflow opens fixed reliability results and report', async ({ page }) => {
  await configureReliabilityFixture(page);
  await openReliability(page);

  const overview = page.getByRole('region', { name: 'Reliability overview' });
  await expect(overview).toContainText('Cronbach’s alpha');
  await expect(overview).toContainText('.93');
  await expect(overview).toContainText('Valid participants');
  await expect(overview).toContainText('12');
  await expect(overview).toContainText('Excluded participants');
  await expect(overview).toContainText('2');
  await expect(overview).toContainText('Scale scoring may allow partial responses, but reliability analysis uses listwise-complete responses.');

  const table = page.getByRole('table');
  await expect(table.getByRole('row')).toHaveCount(4);
  await expect(table.getByRole('rowheader', { name: 'Positive_1' })).toBeVisible();
  await expect(page.getByLabel('Editable report text')).toHaveValue(expectedFakeWorkbookReport);
});

test('constant and opposing items produce factual reliability warnings', async ({ page }) => {
  await configureReliabilityFixture(page, [
    'Positive_1',
    'Positive_2',
    'Positive_3',
    'Opposing_Item',
    'Constant_Item',
  ]);
  await openReliability(page);

  const warnings = page.getByRole('region', { name: 'Warnings and notes' });
  await expect(warnings).toContainText('Cronbach’s alpha is negative');
  await expect(warnings).toContainText('Constant_Item is constant');
  await expect(warnings).toContainText('Opposing_Item has a negative corrected item-total correlation');
  await expect(warnings).toContainText('this alone is not a basis for deleting the item');
});

test('reliability CSV and JSON exports download deterministic results', async ({ page }) => {
  await configureReliabilityFixture(page);
  await openReliability(page);

  const [csvDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download reliability CSV' }).click(),
  ]);
  expect(csvDownload.suggestedFilename()).toBe('reliability_reliability-results.csv');

  const [jsonDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download reliability JSON' }).click(),
  ]);
  expect(jsonDownload.suggestedFilename()).toBe('reliability_reliability-results.json');
});

test('navigation preserves scoring and reliability configuration without console errors', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await configureReliabilityFixture(page);
  await openReliability(page);
  await page.getByLabel('Scale name (optional)').fill('Positive affect');
  await page.getByLabel('Reliability missing-data strategy').selectOption('available-case-threshold');

  await page.getByLabel('Desktop workspace navigation').getByRole('button', { name: 'Questionnaire scoring', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Questionnaire scoring' })).toBeVisible();
  await page.getByRole('button', { name: 'Reliability', exact: true }).click();

  await expect(page.getByLabel('Scale name (optional)')).toHaveValue('Positive affect');
  await expect(page.getByLabel('Reliability missing-data strategy')).toHaveValue('available-case-threshold');
  await expect(page.getByRole('rowheader', { name: 'Positive_1' })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('mobile reliability view is usable and passes axe accessibility checks', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await configureReliabilityFixture(page);
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('button', { name: 'Reliability', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Internal consistency results' })).toBeVisible();
  await expectNoPageOverflow(page);

  const accessibilityScanResults = await new AxeBuilder({ page })
    .include('.reliability-workspace')
    .analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
});
