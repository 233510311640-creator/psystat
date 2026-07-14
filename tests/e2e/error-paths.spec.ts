import { expect, test } from '@playwright/test';
import { openVariableConfiguration, uploadCsv } from './helpers/workflow';

test('rejects unsupported file types', async ({ page }) => {
  await page.goto('/workspace');
  await page.locator('input[type="file"]').setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not a dataset'),
  });
  await expect(page.getByRole('alert').filter({ hasText: 'Unsupported file type' })).toBeVisible();
});

test('rejects files larger than 10 MB using an in-memory fixture', async ({ page }) => {
  await page.goto('/workspace');
  await page.locator('input[type="file"]').setInputFiles({
    name: 'oversized.csv',
    mimeType: 'text/csv',
    buffer: Buffer.alloc((10 * 1024 * 1024) + 1, 65),
  });
  await expect(page.getByRole('alert').filter({ hasText: 'File size exceeds the 10 MB limit' })).toBeVisible();
});

test('rejects an empty CSV with a recoverable validation message', async ({ page }) => {
  await page.goto('/workspace');
  await page.locator('input[type="file"]').setInputFiles({
    name: 'empty.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(''),
  });
  await expect(page.getByRole('alert').filter({ hasText: 'file is empty' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Upload your dataset' })).toBeVisible();
});

test('warns about duplicate column names and mixed data types', async ({ page }) => {
  await uploadCsv(page, 'structural-issues.csv');
  await expect(page.getByText(/Duplicate names/)).toBeVisible();
  await expect(page.getByText(/Mixed types.*Mixed/)).toBeVisible();
  await expect(page.locator('dl > div').filter({ hasText: 'Warnings' }).locator('dd')).toHaveText('2');
});

test('prevents scoring without selected items and rejects an invalid scale range', async ({ page }) => {
  await uploadCsv(page, 'out-of-range.csv');
  await openVariableConfiguration(page);
  await page.getByRole('button', { name: 'Prepare analysis', exact: true }).click();

  await expect(page.getByRole('button', { name: 'Continue to response scale' })).toBeDisabled();
  await expect(page.getByLabel('Configuration needs attention')).toBeVisible();
  await page.getByRole('checkbox', { name: 'Select Stress_1' }).check();
  await page.getByRole('button', { name: 'Continue to response scale' }).click();
  await page.getByLabel('Minimum score').fill('5');
  await page.getByLabel('Maximum score').fill('1');
  await expect(page.getByText('Minimum score must be lower than maximum score.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue to reverse scoring' })).toBeDisabled();
});

test('warns when observed item values fall outside the configured response range', async ({ page }) => {
  await uploadCsv(page, 'out-of-range.csv');
  await openVariableConfiguration(page);
  await page.getByRole('button', { name: 'Prepare analysis', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Select Stress_1' }).check();
  await page.getByRole('button', { name: 'Continue to response scale' }).click();
  await expect(page.getByText('Observed values outside this scale:')).toBeVisible();
  await expect(page.getByText('Stress_1: 1')).toBeVisible();
});
