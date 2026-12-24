import { expect, test, type Page } from '@playwright/test';

const LIFTED = /^matrix\(1, 0, 0, 1, -[45], -[45]\)$/;
const transform = (page: Page, selector: string) =>
  page.locator(selector).evaluate((e) => getComputedStyle(e).transform);

test('titles have the size of the canvas', async ({ page }) => {
  await page.goto('/');
  const h1 = page.locator('h1');
  await expect(h1).toHaveCSS('font-size', '60px');
  await h1.evaluate((e) => e.classList.add('project'));
  await expect(h1).toHaveCSS('font-size', '54px');
});

// No page uses cards or tiles yet: they are added to a real page, with its real styles.
for (const kind of ['btn', 'btn solid', 'card', 'tile']) {
  test(`${kind} has the same hard shadow with mouse and keyboard`, async ({ page }) => {
    await page.goto('/404.html');
    await page.locator('main').evaluate((main, name) => {
      main.innerHTML = `<a id="before" href="/">before</a><br /><br /><a id="piece" class="${name}" href="/">Piece</a>`;
    }, kind);
    const piece = page.locator('#piece');
    await expect(piece).toHaveCSS('box-shadow', 'none');

    await piece.hover();
    await expect.poll(() => transform(page, '#piece')).toMatch(LIFTED);
    const shadow = await piece.evaluate(async (e) => {
      await Promise.all(e.getAnimations().map((animation) => animation.finished));
      return getComputedStyle(e).boxShadow;
    });
    expect(shadow).not.toBe('none');

    await page.mouse.move(0, 0);
    await expect(piece).toHaveCSS('box-shadow', 'none');
    await piece.focus();
    await page.keyboard.press('Shift');
    await expect.poll(() => transform(page, '#piece')).toMatch(LIFTED);
    await expect(piece).toHaveCSS('box-shadow', shadow);
    await expect(piece).toHaveCSS('outline-style', 'solid');
  });
}

test('the footer shows the commit and the date of the build', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('footer')).toContainText(/last build: [0-9a-f]{7} · \d{4}-\d{2}-\d{2}/);
});
