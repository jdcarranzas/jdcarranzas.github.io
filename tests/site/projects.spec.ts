import { expect, test, type Page } from '@playwright/test';

/** The projects that pass the filter. On a phone only one of them is on screen. */
const listed = (page: Page) => page.locator('#projects > li:not([hidden])');
const visible = (page: Page) => page.locator('#projects > li:visible');
const next = (page: Page) => page.getByRole('button', { name: 'Next project' });
const pickSkill = (page: Page, isMobile: boolean, name: string) =>
  isMobile
    ? page.getByRole('combobox', { name: 'skill' }).selectOption(name)
    : page.getByRole('button', { name, exact: true }).click();

test('a skill shows its evidence, is announced and stays in the address', async ({
  page,
  isMobile,
}) => {
  await page.goto('/projects/');
  await expect(listed(page)).toHaveCount(8);
  await expect(page.getByRole('status')).toHaveText('8 projects');

  await pickSkill(page, isMobile, 'CI/CD');
  await expect(listed(page)).toHaveCount(4);
  await expect(page.getByRole('status')).toHaveText('CI/CD · 4 projects show it');
  for (const row of await listed(page).all()) {
    if (isMobile) {
      await expect(visible(page)).toHaveCount(1);
      await expect(row).toBeVisible();
    }
    await expect(row.locator('.text > p:visible')).toHaveCount(1);
    await expect(row.locator('[data-evidence="ci-cd"]')).toBeVisible();
    if (isMobile) await next(page).tap();
  }
  await expect(page).toHaveURL(/\/projects\/\?skill=ci-cd$/);

  // The address opens the same view.
  await page.goto('/');
  await page.goto('/projects/?skill=ci-cd');
  await expect(page.getByRole('status')).toHaveText('CI/CD · 4 projects show it');

  await pickSkill(page, isMobile, 'Java');
  await expect(page.getByRole('status')).toHaveText('Java · 1 project shows it');
  await expect(next(page), 'one project, no arrows').toBeHidden();
});

test('on a phone, one project at a time, with arrows that go round', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto('/projects/');
  const names = await page.locator('#projects h2').allTextContents();
  const values = await page
    .locator('#projects > li')
    .evaluateAll((rows) => rows.map((row) => row.querySelector('.value')?.textContent ?? ''));
  for (const [i, name] of names.entries()) {
    await expect(visible(page)).toHaveCount(1);
    await expect(visible(page).locator('h2')).toHaveText(name.trim());
    await expect(page.locator('.peek')).toHaveText(values[(i + 1) % values.length]!);
    await next(page).tap();
  }
  await expect(visible(page).locator('h2')).toHaveText(names[0]!.trim());
  await page.getByRole('button', { name: 'Previous project' }).tap();
  await expect(visible(page).locator('h2')).toHaveText(names.at(-1)!.trim());
});

test('on a wide screen every row starts in the same column', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.goto('/projects/');
  const starts = await page
    .locator('#projects .row')
    .evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().left));
  expect(starts).toHaveLength(8);
  expect(new Set(starts).size).toBe(1);
  for (const width of [960, 1025, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const cut = await page
      .locator('#projects h2')
      .evaluateAll((names) =>
        names.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent),
      );
    expect(cut, `names wider than their column at ${width} px`).toEqual([]);
  }
});

test('a pillar replaces the skill, and all projects clears both', async ({ page }) => {
  await page.goto('/projects/?skill=evals');
  await expect(listed(page)).toHaveCount(3);
  const pillar = page.getByRole('button', { name: 'Platform & quality' });
  await pillar.click();
  await expect(pillar).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('status')).toHaveText('1 project');
  await expect(listed(page).locator('.evidence:visible')).toHaveCount(0);
  await expect(page).toHaveURL(/\/projects\/\?pillar=platform$/);

  await page.getByRole('button', { name: 'all projects' }).click();
  await expect(listed(page)).toHaveCount(8);
  await expect(page).toHaveURL(/\/projects\/$/);
});

test('an unknown filter shows every project', async ({ page }) => {
  await page.goto('/projects/?skill=cobol&pillar=x');
  await expect(listed(page)).toHaveCount(8);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every project is listed and there are no filters', async ({ page }) => {
    await page.goto('/projects/?skill=evals');
    await expect(visible(page)).toHaveCount(8);
    await expect(page.locator('#filters')).toBeHidden();
  });
});
