import { expect, test, type Download } from '@playwright/test';
import { configureQuestionnaire } from './helpers/workflow';

async function downloadContent(download: Download): Promise<string> {
  const stream = await download.createReadStream();
  if (!stream) throw new Error('The browser did not provide a download stream.');

  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

test('scores Stress_1 through Stress_10 with reverse items, code 99, and an 80 percent threshold', async ({ page }) => {
  await configureQuestionnaire(page);
  await page.getByRole('button', { name: 'Preview scores' }).click();

  await expect(page.getByText('Successfully scored', { exact: true }).first()).toBeVisible();
  const expectedRows = [
    ['P001', '26', '2.6', '0', 'scored'],
    ['P002', '34', '3.4', '0', 'scored'],
    ['P003', '24', '3', '2', 'scored'],
  ];

  for (const [participant, total, mean, missing, status] of expectedRows) {
    const cells = await page.getByRole('row').filter({
      has: page.getByRole('cell', { name: participant, exact: true }),
    }).getByRole('cell').allTextContents();
    expect(cells.slice(-4).map((cell) => cell.trim())).toEqual([total, mean, missing, status]);
  }

  await expect(page.getByText('Stress_4, Stress_5, Stress_7, Stress_8')).toBeVisible();
  await expect(page.getByText('Require at least 80% of items')).toBeVisible();
});

test('downloads deterministic scored CSV and reusable scoring JSON exports', async ({ page }) => {
  await configureQuestionnaire(page);
  await page.getByRole('button', { name: 'Preview scores' }).click();
  await page.getByRole('button', { name: 'Continue to export' }).click();

  const csvDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download scored CSV' }).click();
  const csvDownload = await csvDownloadPromise;
  expect(csvDownload.suggestedFilename()).toBe('questionnaire_scored.csv');
  const csvContent = await downloadContent(csvDownload);
  expect(csvContent).toContain('PsyStat_Total_Score');
  expect(csvContent).toContain('PsyStat_Mean_Score');
  expect(csvContent).toContain('P001,1,2,3,4,5,1,2,3,4,5,Control');
  expect(csvContent).toContain(',26,2.6,0,scored');

  const jsonDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download scoring configuration JSON' }).click();
  const jsonDownload = await jsonDownloadPromise;
  expect(jsonDownload.suggestedFilename()).toBe('questionnaire_scoring-configuration.json');
  const configuration = JSON.parse(await downloadContent(jsonDownload));
  expect(configuration).toMatchObject({
    version: 1,
    configuration: {
      minimumScore: 1,
      maximumScore: 5,
      reverseScoredItemIds: ['col-4', 'col-5', 'col-7', 'col-8'],
      missingDataRule: { mode: 'minimum-percentage', minimumPercentage: 80 },
      includeTotalScore: true,
      includeMeanScore: true,
    },
  });
  expect(configuration.configuration.items).toHaveLength(10);
  expect(configuration.configuration.items[0].missingValueCodes).toEqual([99]);
});
