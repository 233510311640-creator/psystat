import { expect, test } from '@playwright/test';

test('landing page loads, shows its main heading, navigates to the workspace, and has no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  await expect(page).toHaveTitle(/PsyStat/);
  await expect(page.getByRole('heading', {
    level: 1,
    name: /Transparent analysis for psychology questionnaires/,
  })).toBeVisible();

  await page.getByRole('link', { name: 'Analyse a dataset', exact: true }).first().click();
  await expect(page).toHaveURL(/\/workspace$/);
  await expect(page.getByRole('heading', { name: 'Upload your dataset' })).toBeVisible();
  expect(errors).toEqual([]);
});
