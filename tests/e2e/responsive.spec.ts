import { expect, test } from '@playwright/test';
import { expectNoPageOverflow, openVariableConfiguration, uploadCsv } from './helpers/workflow';

test.describe('desktop viewport', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('has no page overflow, exposes desktop navigation, and keeps the workflow usable', async ({ page }) => {
    await page.goto('/workspace');
    await expectNoPageOverflow(page);
    await expect(page.getByRole('complementary', { name: 'Desktop workspace navigation' })).toBeVisible();
    await uploadCsv(page);
    await expectNoPageOverflow(page);
    await openVariableConfiguration(page);
    await expect(page.getByRole('heading', { name: 'Variable definitions' })).toBeVisible();
  });
});

test.describe('mobile viewport', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('has no page overflow, provides an accessible menu, and confines table overflow', async ({ page }) => {
    await page.goto('/workspace');
    await expectNoPageOverflow(page);
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await expect(page.getByRole('complementary', { name: 'Mobile workspace navigation' })).toBeVisible();
    await page.getByRole('complementary', { name: 'Mobile workspace navigation' })
      .getByRole('button', { name: 'Close navigation' })
      .click();

    await uploadCsv(page);
    await expectNoPageOverflow(page);
    const previewScroller = page.getByRole('table').locator('..');
    await expect.poll(async () => previewScroller.evaluate((element) => (
      element.scrollWidth > element.clientWidth
    ))).toBe(true);
    await openVariableConfiguration(page);
    await expect(page.getByRole('button', { name: 'Prepare analysis', exact: true })).toBeVisible();
    await expectNoPageOverflow(page);
  });
});
