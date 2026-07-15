import { expect, test } from '@playwright/test';
import { createAdversarialXlsxFixture, createManySheetXlsxFixture } from './fixtures/xlsx-fixture';

test('untrusted filename, sheet name, headers, cells, URLs, and Unicode controls render only as text', async ({ page }) => {
  const requests: Array<{ method: string; url: string }> = [];
  page.on('request', (request) => requests.push({ method: request.method(), url: request.url() }));
  await page.goto('/workspace');
  requests.length = 0;
  const maliciousFilename = '"><img onerror=window.__psystatXss=1>.xlsx';
  await page.locator('input[type="file"]').setInputFiles({
    name: maliciousFilename,
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: createAdversarialXlsxFixture(),
  });

  await expect(page.getByRole('heading', { name: 'Review dataset' })).toBeVisible();
  await expect(page.getByText(maliciousFilename, { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Sheet:').locator('..')).toContainText('<img onerror=__xss=1>');
  await expect(page.getByRole('columnheader', { name: '<img src=x onerror=window.__psystatXss=1>' })).toBeVisible();
  await expect(page.getByRole('cell', { name: '<script>window.__psystatXss=1</script>' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'javascript:alert(1)' })).toBeVisible();
  await expect(page.getByRole('cell', { name: '<svg onload=window.__psystatXss=1>' })).toBeVisible();
  expect(await page.evaluate(() => (window as typeof window & { __psystatXss?: number }).__psystatXss)).toBeUndefined();
  await expect(page.locator('script').filter({ hasText: '__psystatXss=1' })).toHaveCount(0);
  expect(requests.filter(({ method }) => method !== 'GET')).toEqual([]);
  expect(requests.some(({ url }) => url.includes('__psystatXss'))).toBe(false);

  await page.getByRole('button', { name: 'Reset analysis' }).click();
  await expect(page.getByRole('heading', { name: 'Upload your dataset' })).toBeVisible();
  await expect(page.getByText(maliciousFilename, { exact: true })).toHaveCount(0);
});

test('rejects MIME mismatches and corrupted workbooks before analysis', async ({ page }) => {
  await page.goto('/workspace');
  const input = page.locator('input[type="file"]');
  await input.setInputFiles({ name: 'mismatch.csv', mimeType: 'application/pdf', buffer: Buffer.from('A,B\n1,2') });
  await expect(page.getByRole('alert').filter({ hasText: 'does not match .csv' })).toBeVisible();

  await input.setInputFiles({
    name: 'corrupted.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x62, 0x61, 0x64]),
  });
  await expect(page.getByRole('alert').filter({ hasText: /corrupted|unsupported|valid ZIP/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Upload your dataset' })).toBeVisible();
});

test('rejects excessive rows, columns, and cell length with actionable limits', async ({ page }) => {
  await page.goto('/workspace');
  const input = page.locator('input[type="file"]');

  const manyColumns = `${Array.from({ length: 501 }, (_, index) => `C${index}`).join(',')}\n${Array(501).fill('1').join(',')}`;
  await input.setInputFiles({ name: 'wide.csv', mimeType: 'text/csv', buffer: Buffer.from(manyColumns) });
  await expect(page.getByRole('alert').filter({ hasText: '500-column safety limit' })).toBeVisible();

  const manyRows = `ID,Value\n${Array.from({ length: 50_001 }, (_, index) => `${index},1`).join('\n')}`;
  await input.setInputFiles({ name: 'long.csv', mimeType: 'text/csv', buffer: Buffer.from(manyRows) });
  await expect(page.getByRole('alert').filter({ hasText: '50,000-row safety limit' })).toBeVisible();

  await input.setInputFiles({ name: 'long-cell.csv', mimeType: 'text/csv', buffer: Buffer.from(`ID,Value\n1,${'x'.repeat(10_001)}`) });
  await expect(page.getByRole('alert').filter({ hasText: '10,000-character safety limit' })).toBeVisible();

  await input.setInputFiles({
    name: 'many-sheets.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: createManySheetXlsxFixture(),
  });
  await expect(page.getByRole('alert').filter({ hasText: '20-worksheet safety limit' })).toBeVisible();
});

test('responses include the configured security headers', async ({ page }) => {
  const response = await page.goto('/');
  expect(response).not.toBeNull();
  const headers = response!.headers();
  expect(headers['strict-transport-security']).toContain('max-age=63072000');
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('no-referrer');
  expect(headers['permissions-policy']).toContain('camera=()');
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['content-security-policy']).toContain("object-src 'none'");
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
});
