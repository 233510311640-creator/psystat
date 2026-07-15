import path from 'node:path';
import { expect, type Page } from '@playwright/test';

export const fixturePath = (name: string): string => (
  path.join(process.cwd(), 'tests', 'e2e', 'fixtures', name)
);

export async function uploadCsv(page: Page, name = 'questionnaire.csv'): Promise<void> {
  await page.goto('/workspace');
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });
  await page.locator('input[type="file"]').setInputFiles(fixturePath(name));
  await expect(page.getByRole('heading', { name: 'Review dataset' })).toBeVisible();
}

export async function openVariableConfiguration(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Configure variables', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Configure variables' })).toBeVisible();
}

export async function prepareQuestionnaire(page: Page): Promise<void> {
  await uploadCsv(page);
  await openVariableConfiguration(page);
  await page.getByLabel('Missing-value codes to apply').fill('99');
  await page.getByRole('button', { name: 'Apply to included variables' }).click();
  await page.getByRole('button', { name: 'Prepare analysis', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Questionnaire scoring' })).toBeVisible();
}

async function checkControlledCheckbox(page: Page, name: string): Promise<void> {
  const checkbox = page.getByRole('checkbox', { name, exact: true });
  await checkbox.evaluate((element: HTMLInputElement) => element.click());
  await expect(checkbox).toBeChecked();
}

async function clickWorkflowButton(page: Page, name: string): Promise<void> {
  const button = page.getByRole('button', { name, exact: true });
  await expect(button).toBeEnabled();
  await button.evaluate((element: HTMLButtonElement) => element.click());
}

export async function configureQuestionnaire(page: Page): Promise<void> {
  await prepareQuestionnaire(page);

  for (let item = 1; item <= 10; item += 1) {
    await checkControlledCheckbox(page, `Select Stress_${item}`);
  }

  await clickWorkflowButton(page, 'Continue to response scale');
  await expect(page.getByLabel('Minimum score')).toBeVisible();
  await page.getByLabel('Minimum score').fill('1');
  await page.getByLabel('Maximum score').fill('5');
  await clickWorkflowButton(page, 'Continue to reverse scoring');
  await expect(page.getByRole('checkbox', { name: 'Reverse score Stress_4' })).toBeVisible();

  for (const item of [4, 5, 7, 8]) {
    await checkControlledCheckbox(page, `Reverse score Stress_${item}`);
  }

  await clickWorkflowButton(page, 'Continue to missing-data rule');
  await expect(page.getByRole('radio', { name: /Allow partial scoring/ })).toBeVisible();
  await page.getByRole('radio', { name: /Allow partial scoring/ }).check();
  await page.getByLabel('Minimum completion percentage').fill('80');
  await clickWorkflowButton(page, 'Continue to score definitions');
  await expect(page.getByRole('checkbox', { name: 'Create total score' })).toBeVisible();

  const totalScore = page.getByRole('checkbox', { name: 'Create total score' });
  const meanScore = page.getByRole('checkbox', { name: 'Create mean score' });
  if (!(await totalScore.isChecked())) await totalScore.check();
  if (!(await meanScore.isChecked())) await meanScore.check();
}

export async function configureReliabilityFixture(
  page: Page,
  itemNames: string[] = ['Positive_1', 'Positive_2', 'Positive_3']
): Promise<void> {
  await uploadCsv(page, 'reliability.csv');
  await openVariableConfiguration(page);
  await page.getByLabel('Missing-value codes to apply').fill('99');
  await page.getByRole('button', { name: 'Apply to included variables' }).click();
  await page.getByRole('button', { name: 'Prepare analysis', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Questionnaire scoring' })).toBeVisible();

  for (const itemName of itemNames) {
    await checkControlledCheckbox(page, `Select ${itemName}`);
  }

  await clickWorkflowButton(page, 'Continue to response scale');
  await page.getByLabel('Minimum score').fill('1');
  await page.getByLabel('Maximum score').fill('5');
  await clickWorkflowButton(page, 'Continue to reverse scoring');
  await clickWorkflowButton(page, 'Continue to missing-data rule');
  await page.getByRole('radio', { name: /Require all items/ }).check();
  await clickWorkflowButton(page, 'Continue to score definitions');
}

export async function openReliability(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Reliability', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Internal consistency results' })).toBeVisible();
}

export async function expectNoPageOverflow(page: Page): Promise<void> {
  await expect.poll(async () => page.evaluate(() => (
    document.documentElement.scrollWidth > document.documentElement.clientWidth
  ))).toBe(false);
}
