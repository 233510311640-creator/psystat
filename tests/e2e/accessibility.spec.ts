import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { openVariableConfiguration, uploadCsv } from './helpers/workflow';

async function expectNoSeriousAccessibilityViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const violations = results.violations
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      targets: violation.nodes.map((node) => node.target.join(' ')),
    }));

  expect(violations).toEqual([]);
}

test('landing page and upload step have no serious axe violations', async ({ page }) => {
  await page.goto('/');
  await expectNoSeriousAccessibilityViolations(page);
  await page.goto('/workspace');
  await expectNoSeriousAccessibilityViolations(page);
});

test('variable configuration and questionnaire scoring have no serious axe violations', async ({ page }) => {
  await uploadCsv(page);
  await openVariableConfiguration(page);
  await expectNoSeriousAccessibilityViolations(page);
  await page.getByRole('button', { name: 'Prepare analysis', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Questionnaire scoring' })).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
});
