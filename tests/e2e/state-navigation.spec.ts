import { expect, test } from '@playwright/test';
import { configureQuestionnaire, uploadCsv } from './helpers/workflow';

test('backward navigation preserves imported data and scoring configuration', async ({ page }) => {
  await configureQuestionnaire(page);
  await page.getByRole('button', { name: 'Back to variables' }).click();
  await expect(page.getByLabel('Missing-value codes for Stress_1', { exact: true })).toHaveValue('99');

  await page.getByRole('button', { name: 'Prepare analysis', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Select Stress_1', exact: true })).toBeChecked();
  await page.getByRole('button', { name: /Reverse scoring/ }).click();
  await expect(page.getByRole('checkbox', { name: 'Reverse score Stress_4' })).toBeChecked();
  await page.getByRole('button', { name: /Missing-data rule/ }).click();
  await expect(page.getByLabel('Minimum completion percentage')).toHaveValue('80');
});

test('reset clears the session and refresh returns the in-memory workflow to upload', async ({ page }) => {
  await uploadCsv(page);
  await page.getByRole('button', { name: 'Reset analysis' }).click();
  await expect(page.getByRole('heading', { name: 'Upload your dataset' })).toBeVisible();
  await expect(page.getByText('Untitled analysis')).toBeVisible();

  await uploadCsv(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Upload your dataset' })).toBeVisible();
  await expect(page.getByText('Untitled analysis')).toBeVisible();
});
