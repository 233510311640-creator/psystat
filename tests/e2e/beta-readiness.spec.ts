import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const informationPages = [
  ['/privacy', 'Your dataset stays in your browser'],
  ['/methodology', 'Transparent questionnaire calculations'],
  ['/limitations', 'What PsyStat does—and does not—tell you'],
  ['/help', 'From file to reliability result'],
] as const;

async function expectNoSeriousAxeViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(results.violations.filter(({ impact }) => impact === 'serious' || impact === 'critical')).toEqual([]);
}

test('landing navigation links and private-beta notice are ready', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(/PsyStat is currently in private beta/)).toBeVisible();
  for (const [path] of informationPages) {
    const label = path.slice(1).replace(/^./, (letter) => letter.toUpperCase());
    await expect(page.getByRole('link', { name: label, exact: true }).last()).toHaveAttribute('href', path);
  }
});

for (const [path, heading] of informationPages) {
  test(`${path} loads without console errors and passes accessibility checks`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page).toHaveTitle(/PsyStat/);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expectNoSeriousAxeViolations(page);
    expect(errors).toEqual([]);
  });
}

test('example dataset downloads from landing and help pages', async ({ page }) => {
  for (const path of ['/', '/help']) {
    await page.goto(path);
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download example dataset', exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('psystat-stress-example.csv');
  }
});

test('beta feedback validates fields and exports JSON locally', async ({ page }) => {
  await page.goto('/beta-feedback');
  await expect(page.getByText(/Do not paste sensitive research data/)).toBeVisible();
  await page.getByRole('radio', { name: '4', exact: true }).check();
  await page.getByLabel('Which step was confusing?').fill('The completion threshold explanation.');
  await page.getByLabel('Did the result match expectations?').selectOption({ label: 'Yes' });
  await page.getByLabel('What feature was most useful?').fill('The scoring preview.');
  await page.getByLabel('What should be improved?').fill('Add a shorter hint near the setting.');
  await page.getByLabel('Would you use PsyStat again?').selectOption({ label: 'Yes' });
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export feedback as JSON' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('psystat-beta-feedback.json');
  await expect(page.getByRole('status')).toContainText('Feedback exported');
  await expectNoSeriousAxeViolations(page);
});

test('mobile help and feedback pages remain usable without horizontal page overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/help', '/beta-feedback']) {
    await page.goto(path);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
  await expect(page.getByRole('button', { name: 'Export feedback as JSON' })).toBeVisible();
});

test('dataset upload makes no data request or browser-storage record and reset clears memory', async ({ page }) => {
  const sentinel = 'PRIVACY_SENTINEL_771';
  const fileName = 'privacy-check.csv';
  const requests: Array<{ method: string; url: string }> = [];
  page.on('request', (request) => requests.push({ method: request.method(), url: request.url() }));

  await page.goto('/workspace');
  requests.length = 0;
  await page.locator('input[type="file"]').setInputFiles({
    name: fileName,
    mimeType: 'text/csv',
    buffer: Buffer.from(`Participant_ID,Stress_1,Stress_2\n${sentinel},1,2`),
  });
  await expect(page.getByRole('heading', { name: 'Review dataset' })).toBeVisible();
  expect(requests.filter(({ method }) => method !== 'GET')).toEqual([]);
  expect(requests.some(({ url }) => url.includes(sentinel) || url.includes(fileName))).toBe(false);

  const storage = await page.evaluate(() => ({
    cookies: document.cookie,
    local: Object.entries(localStorage),
    session: Object.entries(sessionStorage),
    url: location.href,
  }));
  expect(JSON.stringify(storage)).not.toContain(sentinel);
  expect(JSON.stringify(storage)).not.toContain(fileName);

  await page.getByRole('button', { name: 'Reset analysis' }).click();
  await expect(page.getByRole('heading', { name: 'Upload your dataset' })).toBeVisible();
  await expect(page.getByText('Untitled analysis')).toBeVisible();
  await expect(page.getByText(fileName)).toHaveCount(0);
});
