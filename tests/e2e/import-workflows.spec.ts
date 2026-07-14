import { expect, test } from '@playwright/test';
import { createXlsxFixture } from './fixtures/xlsx-fixture';
import { openVariableConfiguration, uploadCsv } from './helpers/workflow';

test('CSV import renders the preview, reports dimensions, and preserves variable configuration across steps', async ({ page }) => {
  await uploadCsv(page);

  await expect(page.locator('dl > div').filter({ hasText: 'Rows' }).locator('dd')).toHaveText('3');
  await expect(page.locator('dl > div').filter({ hasText: 'Columns' }).locator('dd')).toHaveText('12');
  await expect(page.getByRole('heading', { name: 'Data preview' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Stress_10' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'P001' })).toBeVisible();

  await openVariableConfiguration(page);
  const groupRow = page.getByRole('row').filter({ has: page.getByText('Group', { exact: true }) });
  await groupRow.getByRole('combobox').selectOption('ordinal');
  await expect(groupRow.getByRole('combobox')).toHaveValue('ordinal');

  await page.getByRole('button', { name: 'Back to dataset' }).click();
  await openVariableConfiguration(page);
  await expect(
    page.getByRole('row').filter({ has: page.getByText('Group', { exact: true }) }).getByRole('combobox')
  ).toHaveValue('ordinal');
});

test('XLSX import uses the first sheet, preserves headers, renders a preview, and detects missing values', async ({ page }) => {
  await page.goto('/workspace');
  await page.locator('input[type="file"]').setInputFiles({
    name: 'questionnaire.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: createXlsxFixture(),
  });

  await expect(page.getByRole('heading', { name: 'Review dataset' })).toBeVisible();
  await expect(page.getByText('Sheet:').locator('..')).toContainText('Responses');
  await expect(page.getByRole('columnheader', { name: 'Participant_ID' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Stress_2' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'X002' })).toBeVisible();
  await expect(page.locator('dl > div').filter({ hasText: 'Rows' }).locator('dd')).toHaveText('3');
  await expect(page.locator('dl > div').filter({ hasText: 'Missing' }).locator('dd')).toHaveText('1');
});
