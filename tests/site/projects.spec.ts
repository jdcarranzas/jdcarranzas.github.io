import { expect, test, type Page } from '@playwright/test';

const visible = (page: Page) => page.locator('#projects > li:visible');
const pickSkill = (page: Page, isMobile: boolean, name: string) =>
  isMobile
    ? page.getByRole('combobox', { name: 'skill' }).selectOption(name)
    : page.getByRole('button', { name, exact: true }).click();

test('a skill shows its evidence, is announced and stays in the address', async ({
  page,
  isMobile,
}) => {
  await page.goto('/projects/');
  await expect(visible(page)).toHaveCount(8);
  await expect(page.getByRole('status')).toHaveText('8 projects');

  await pickSkill(page, isMobile, 'CI/CD');
  await expect(visible(page)).toHaveCount(4);
  await expect(page.getByRole('status')).toHaveText('CI/CD · 4 projects show it');
  for (const row of await visible(page).all()) {
    await expect(row.locator('.text > p:visible')).toHaveCount(1);
    await expect(row.locator('[data-evidence="ci-cd"]')).toBeVisible();
  }
  await expect(page).toHaveURL(/\/projects\/\?skill=ci-cd$/);

  // The address opens the same view.
  await page.goto('/');
  await page.goto('/projects/?skill=ci-cd');
  await expect(page.getByRole('status')).toHaveText('CI/CD · 4 projects show it');

  await pickSkill(page, isMobile, 'Java');
  await expect(page.getByRole('status')).toHaveText('Java · 1 project shows it');
});

test('a pillar replaces the skill, and all projects clears both', async ({ page }) => {
  await page.goto('/projects/?skill=evals');
  await expect(visible(page)).toHaveCount(3);
  const pillar = page.getByRole('button', { name: 'Platform & quality' });
  await pillar.click();
  await expect(pillar).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('status')).toHaveText('1 project');
  await expect(visible(page).locator('.evidence:visible')).toHaveCount(0);
  await expect(page).toHaveURL(/\/projects\/\?pillar=platform$/);

  await page.getByRole('button', { name: 'all projects' }).click();
  await expect(visible(page)).toHaveCount(8);
  await expect(page).toHaveURL(/\/projects\/$/);
});

test('an unknown filter shows every project', async ({ page }) => {
  await page.goto('/projects/?skill=cobol&pillar=x');
  await expect(visible(page)).toHaveCount(8);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every project is listed and there are no filters', async ({ page }) => {
    await page.goto('/projects/?skill=evals');
    await expect(visible(page)).toHaveCount(8);
    await expect(page.locator('#filters')).toBeHidden();
  });
});
