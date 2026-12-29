import { expect, test, type Page } from '@playwright/test';
import { touchingLabels } from './labels';
import { expectStops } from './screen';

const KEYCLOAK = '/projects/keycloak-e2e/';
const slider = (page: Page) => page.getByRole('slider', { name: 'time since the fault' });
const value = async (page: Page) => Number(await slider(page).inputValue());
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const reading = (page: Page, key: string) => page.locator(`[data-reading="${key}"]`);
/** Opens the page with the toy on screen and paused. */
async function openPaused(page: Page) {
  await page.goto(KEYCLOAK);
  await slider(page).scrollIntoViewIfNeeded();
  await button(page, 'pause').click();
  await slider(page).scrollIntoViewIfNeeded();
}

test('plays only on screen, and stops with pause or reduced motion', async ({ page }) => {
  await page.goto(KEYCLOAK);
  const moves = async () => {
    const before = await value(page);
    await page.waitForTimeout(400);
    return (await value(page)) !== before;
  };
  await page.locator('#s06').scrollIntoViewIfNeeded();
  await expectStops(moves);
  await page.locator('#curves').scrollIntoViewIfNeeded();
  await expect.poll(moves, 'on screen').toBe(true);
  await button(page, 'pause').click();
  expect(await moves(), 'paused').toBe(false);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.locator('#curves').scrollIntoViewIfNeeded();
  await expect(button(page, 'play')).toBeVisible();
  expect(await moves(), 'reduced motion').toBe(false);
  await expect(reading(page, 'clock')).toHaveText('T+150 s');
  await button(page, 'recover').click();
  expect(await value(page)).toBe(360);
});

test('recover goes to the moment the fault was removed and plays on', async ({ page }) => {
  await openPaused(page);
  await button(page, 'saturate').click();
  await expect(button(page, 'saturate')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-story="saturation"]')).toBeVisible();
  await expect(page.locator('[data-story="database"]')).toBeHidden();
  await expect(slider(page)).toHaveAttribute('max', '600');
  await button(page, 'recover').click();
  // Tapping the button may leave the curves off screen, and there the toy waits.
  await page.locator('#curves').scrollIntoViewIfNeeded();
  await expect.poll(() => value(page)).toBeGreaterThan(360);
  await expect(reading(page, 'alert')).toHaveText('LB burn rate');
  // At the end, again from the start.
  await slider(page).focus();
  await page.keyboard.press('End');
  await button(page, 'replay').click();
  await expect.poll(() => value(page)).toBeLessThan(0);
});

test('the slider follows the pointer and settles on a sample', async ({ page }) => {
  await openPaused(page);
  const box = (await slider(page).boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.3, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5137, y, { steps: 5 });
  const dragged = await value(page);
  expect(dragged % 15, 'free while dragged').not.toBe(0);
  const valid = Math.round(dragged / 15) * 15;
  await expect(reading(page, 'clock')).toHaveText(`T+${valid} s`);
  await expect(slider(page)).toHaveAttribute('aria-valuetext', `T+${valid} s`);
  await page.mouse.up();
  await expect.poll(() => value(page)).toBe(valid);

  await slider(page).focus();
  for (const [key, to] of [
    ['ArrowRight', valid + 15],
    ['PageDown', valid - 45],
    ['End', 540],
    ['Home', -60],
  ] as const) {
    await page.keyboard.press(key);
    await expect.poll(() => value(page), key).toBe(to);
  }
  await expect(slider(page)).toHaveAttribute('aria-valuetext', 'T−60 s');
});

test('labels do not touch, and texts fit in the topology', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(KEYCLOAK);
  await page.evaluate(() => document.fonts.ready);
  for (const width of isMobile ? [360, 390, 700] : [960, 1100, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    for (const drill of ['kill a replica', 'kill the database', 'saturate']) {
      await button(page, drill).click();
      const where = `${drill} at ${width} px`;
      const lines = (await page.locator('#topology svg').boundingBox())!;
      expect(lines, where).toEqual(
        await page
          .locator('.map')
          .boundingBox()
          .then((box) => ({ ...box, height: 350 })),
      );
      expect(await touchingLabels(page.locator('#curves')), where).toEqual([]);
      const cut = await page
        .locator('.node')
        .evaluateAll((nodes) =>
          nodes.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent),
        );
      expect(cut, where).toEqual([]);
    }
  }
});

test('on a phone the toy reads in order, and curves and slider share the screen', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(KEYCLOAK);
  const tops = [];
  for (const piece of ['#recover', '.stories', '#curves', '#time', 'dl', '#topology'])
    tops.push((await page.locator(piece).boundingBox())!.y);
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  const height = async () => page.evaluate(() => document.documentElement.scrollHeight);
  const before = await height();
  await button(page, 'kill a replica').click();
  expect(await height(), 'changing the drill does not move the page').toBe(before);

  await page.locator('#curves').evaluate((e) => {
    scrollTo(0, e.getBoundingClientRect().top + scrollY - 80);
  });
  await expect(page.locator('#curves')).toBeInViewport({ ratio: 1 });
  await expect(slider(page)).toBeInViewport({ ratio: 1 });

  // Tables: the name of the row, and under it its values side by side.
  const row = page.locator('tbody tr').first();
  const name = (await row.locator('th').boundingBox())!;
  const cells = await row.locator('td').all();
  const [first, second] = [(await cells[0]!.boundingBox())!, (await cells[1]!.boundingBox())!];
  expect(first.y).toBeGreaterThanOrEqual(name.y + name.height);
  expect(second.y).toBe(first.y);
  expect(name.width).toBeGreaterThan(first.width * 2);
  await expect(cells[0]!).toContainText('liveness');
});

test('the finger moves the slider or the page, never both', async ({
  page,
  isMobile,
  browserName,
}) => {
  await openPaused(page);
  await expect(slider(page)).toHaveCSS('touch-action', 'pan-y');
  test.skip(!isMobile || browserName !== 'chromium', 'only Chromium can send a real gesture');
  const session = await page.context().newCDPSession(page);
  const swipe = async (dx: number, dy: number) => {
    const box = (await slider(page).boundingBox())!;
    const share = (Number(await slider(page).inputValue()) + 60) / 600;
    const x = box.x + 8 + share * (box.width - 16);
    const y = box.y + box.height / 2;
    const send = (type: string, points: { x: number; y: number }[]) =>
      session.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: points });
    await send('touchStart', [{ x, y }]);
    for (let i = 1; i <= 10; i++)
      await send('touchMove', [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }]);
    await send('touchEnd', []);
    await page.waitForTimeout(400);
  };
  const scroll = () => page.evaluate(() => scrollY);
  await slider(page).focus();
  await page.keyboard.press('Home');
  await expect.poll(() => value(page)).toBe(-60);

  const top = await scroll();
  await swipe(120, 0);
  const moved = await value(page);
  expect(moved).toBeGreaterThan(60);
  expect(moved % 15).toBe(0);
  expect(await scroll()).toBe(top);

  await swipe(0, -150);
  expect(await value(page)).toBe(moved);
  expect(await scroll()).toBeGreaterThan(top + 50);
});

test('the drawing follows the theme', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(KEYCLOAK);
  const color = (selector: string, property: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((e, name) => getComputedStyle(e).getPropertyValue(name), property);
  const accent = await color('.tile.figure', 'background-color');
  const dark = await color('.played .ink', 'stroke');
  expect(await color('.played .acc', 'stroke')).toBe(accent);
  await page.getByRole('switch', { name: 'Dark mode' }).click();
  expect(await color('.played .ink', 'stroke')).not.toBe(dark);
  // One accent in both themes.
  expect(await color('.played .acc', 'stroke')).toBe(accent);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the whole recording is there, without buttons or slider', async ({ page }) => {
    await page.goto(KEYCLOAK);
    await expect(page.locator('#curves')).toContainText('alert +92 s');
    await expect(page.locator('#curves')).toHaveCSS('--p', '1');
    await expect(reading(page, 'clock')).toHaveText('T+540 s');
    await expect(page.locator('#recover')).toBeHidden();
    await expect(page.locator('#time')).toBeHidden();
  });
});
