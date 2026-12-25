import { expect, test, type Page } from '@playwright/test';
import { expectOnScreen, scroll, toTop } from './screen';

const slider = (page: Page) => page.getByRole('slider', { name: 'score needed to get in' });
const figure = (page: Page, name: string) => page.locator(`#cutoff [data-figure="${name}"]`);
const headline = (page: Page, i: number) => page.locator(`[data-case="${i}"]`);

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'reduce') {
  await page.emulateMedia({ reducedMotion });
  await page.goto('/projects/ai-news-agent/');
  await page.evaluate(() => document.fonts.ready);
  await toTop(page.locator('#cutoff'));
}
/** Where the line is, from 0 at the end of lane `low` to 1 at the end of the next one up. */
const between = (page: Page, low: number) =>
  page.evaluate((low) => {
    const end = (score: number) =>
      document.querySelector(`.lane[data-score="${score}"]`)!.getBoundingClientRect().bottom;
    const line = document.querySelector('#cut-line')!.getBoundingClientRect().bottom;
    return (end(low) - line) / (end(low) - end(low + 1));
  }, low);

test('while dragged, the line follows the thumb and the figures use the nearest score', async ({
  page,
}) => {
  await open(page, 'no-preference');
  const drag = (value: number) =>
    slider(page).evaluate((e, value) => {
      (e as HTMLInputElement).value = String(value);
      e.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
  await drag(7.4);
  expect(await between(page, 7)).toBeCloseTo(0.4, 1);
  await expect(figure(page, 'f1')).toHaveText('0.968');
  await drag(8.6);
  expect(await between(page, 8)).toBeCloseTo(0.6, 1);
  await expect(figure(page, 'f1')).toHaveText('0.316');
  await expect(slider(page)).toHaveAttribute('aria-valuetext', '9');
  await slider(page).dispatchEvent('change');
  await expect(slider(page)).toHaveValue('9');
  await expect.poll(() => between(page, 8)).toBeCloseTo(1, 1);
});

test('keys, figures and the marks of the headlines', async ({ page }) => {
  await open(page);
  const misses = page.locator('#cutoff .miss');
  await expect(misses).toHaveCount(1);
  await slider(page).focus();
  for (const [key, f1, lost] of [
    ['ArrowRight', '0.968', 1],
    ['PageUp', '0.897', 3],
    ['ArrowUp', '0.316', 13],
    ['End', '0.118', 15],
  ] as const) {
    await page.keyboard.press(key);
    await expect(figure(page, 'f1')).toHaveText(f1);
    await expect(figure(page, 'lost')).toHaveText(String(lost));
    await expect(figure(page, 'wrong')).toHaveText('0');
    await expect(misses).toHaveCount(lost);
  }
  await page.keyboard.press('Home');
  await expect(page.locator('#cut-story')).toContainText('Going lower changes nothing');
  await expect(misses).toHaveCount(1);
});

test('a headline tells its score, its trap, and what happens to it', async ({ page, isMobile }) => {
  await open(page);
  const detail = page.locator('#cutoff .detail:visible');
  await page.getByRole('button', { name: 'GPT-4 Released by OpenAI' }).focus();
  await page.keyboard.press('Enter');
  await expect(detail).toHaveCount(1);
  await expect(detail).toContainText('headline 1 · easy · scored 10');
  await expect(detail).toContainText('it is kept');
  const trap = page.locator('#cutoff .detail', { hasText: 'artificial insemination' });
  const id = (await trap.getAttribute('id'))!.replace('headline-', '');
  await headline(page, Number(id)).click();
  await expect(trap).toBeVisible();
  await expect(detail).toHaveCount(1);
  await expect(headline(page, Number(id))).toHaveAttribute('aria-pressed', 'true');
  if (!isMobile) return;
  await expect(page.locator('#cut-story')).toBeHidden();
  await slider(page).press('ArrowRight');
  await expect(page.locator('#cut-story')).toBeVisible();
});

for (const [width, screen] of [
  [390, 844],
  [360, 704],
] as const)
  test(`at ${width} × ${screen}, what is touched and what changes share the screen, and nothing jumps`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile);
    test.setTimeout(30_000);
    await page.setViewportSize({ width, height: screen });
    await open(page);
    const top = await scroll(page);
    const lanes = page.locator('.lanes');
    const place = (await lanes.boundingBox())!.y;
    const seen = [
      slider(page),
      page.locator('#cut-now'),
      page.locator('#cutoff dl'),
      ...(screen === 844 ? [lanes] : []),
    ];
    await slider(page).focus();
    await page.keyboard.press('Home');
    for (let cutoff = 1; cutoff <= 10; cutoff++) {
      await expect(page.locator('#cut-now')).toHaveText(String(cutoff));
      await expectOnScreen(page, [...seen, page.locator('#cut-story')], `${cutoff}`, screen);
      expect((await lanes.boundingBox())!.y).toBe(place);
      await page.keyboard.press('ArrowRight');
    }
    for (let i = 0; i < 30; i++) {
      const box = (await headline(page, i).boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
      await headline(page, i).dispatchEvent('click');
      await expectOnScreen(page, [...seen, page.locator('.detail.on')], `headline ${i}`, screen);
      expect((await lanes.boundingBox())!.y).toBe(place);
    }
    expect(await scroll(page)).toBe(top);
    const cut = await page
      .locator('#cutoff *')
      .evaluateAll((all) =>
        all
          .filter((e) => e.clientWidth > 1 && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.className || e.textContent),
      );
    expect(cut).toEqual([]);
  });

test('the survival waits in its final state for somebody', async ({ page }) => {
  await open(page, 'no-preference');
  const state = page.locator('#survival-state');
  await page.locator('#survival').scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await expect(state).toHaveText('8 of 240 kept');
  await page.getByRole('button', { name: 'reset' }).click();
  await expect(state).toHaveText('240 stories in');
  await page.getByRole('button', { name: 'run filter' }).click();
  await expect(state).toHaveText('8 of 240 kept');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the figures, the story and every headline can be read', async ({ page }) => {
    await page.goto('/projects/ai-news-agent/');
    await expect(figure(page, 'f1')).toHaveText('0.968');
    await expect(page.locator('#cut-story')).toBeVisible();
    await expect(page.locator('#cutoff .detail:visible')).toHaveCount(30);
    await expect(slider(page)).toBeHidden();
    await expect(page.locator('#survival-run')).toBeHidden();
    const boxes = await page.locator('#cutoff > *, #cutoff .detail').evaluateAll((all) =>
      all
        .filter((e) => e.checkVisibility() && !e.matches('.details'))
        .map((e) => e.getBoundingClientRect())
        .map(({ top, bottom }) => [top, bottom] as const)
        .sort((a, b) => a[0] - b[0]),
    );
    boxes.slice(1).forEach(([y], i) => expect(y).toBeGreaterThanOrEqual(boxes[i]![1] - 0.5));
  });
});
