import { expect, test, type Page } from '@playwright/test';

/** Points of the 100 × 50 drawing: the stem of the J and the middle of the square. */
const STEM = [31, 15] as const;
const SQUARE = [94, 44] as const;

/** Average paint, and its color, in a small box around a point of the drawing. */
const paint = (page: Page, [x, y]: readonly [number, number]) =>
  page.locator('.mark canvas').evaluate(
    (element, at) => {
      const canvas = element as HTMLCanvasElement;
      const { width, height } = canvas;
      const scale = (0.72 * width) / 100;
      const half = Math.round(scale * 4);
      const left = Math.round(width / 2 + (at.x - 50) * scale) - half;
      const top = Math.round(height / 2 + (at.y - 25) * scale) - half;
      const { data } = canvas.getContext('2d')!.getImageData(left, top, half * 2, half * 2);
      const sum = [0, 0, 0, 0];
      for (let i = 0; i < data.length; i += 4) {
        const alpha = data[i + 3]!;
        sum[3]! += alpha;
        for (let k = 0; k < 3; k++) sum[k]! += data[i + k]! * alpha;
      }
      return {
        amount: sum[3]! / (data.length / 4),
        color: sum.slice(0, 3).map((total) => total / sum[3]!),
      };
    },
    { x, y },
  );
const onPage = async (page: Page, [x, y]: readonly [number, number]) => {
  const box = (await page.locator('.mark svg').boundingBox())!;
  return [box.x + (x / 100) * box.width, box.y + (y / 50) * box.height] as const;
};
const frames = (page: Page) =>
  page.evaluate(() => (window as unknown as { frames: number }).frames);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const counted = window as unknown as { frames: number };
    counted.frames = 0;
    const original = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => {
      counted.frames++;
      return original(callback);
    };
  });
});

test('the dots move away from the pointer, come back, and then nothing runs', async ({ page }) => {
  await page.goto('/');
  await page.locator('.mark').scrollIntoViewIfNeeded();
  await expect(page.locator('.mark.ready')).toHaveCount(1);
  const rest = (await paint(page, STEM)).amount;
  expect(rest).toBeGreaterThan(20);

  await page.mouse.move(...(await onPage(page, STEM)));
  await expect.poll(async () => (await paint(page, STEM)).amount).toBeLessThan(rest / 3);

  await page.mouse.move(0, 0);
  await expect.poll(async () => (await paint(page, STEM)).amount).toBeGreaterThan(rest * 0.8);
  let before = -1;
  await expect
    .poll(async () => {
      const same = before === (await frames(page));
      before = await frames(page);
      return same;
    })
    .toBe(true);
  await page.waitForTimeout(500);
  expect(await frames(page)).toBe(before);
});

test('the colors follow the theme, and the dots follow the width', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.mark.ready')).toHaveCount(1);
  const difference = async () => {
    const [letter, square] = await page.locator('.mark canvas').evaluate((e) => {
      const probe = document.createElement('i');
      e.after(probe);
      probe.style.color = 'var(--accent)';
      const read = (element: Element) =>
        getComputedStyle(element)
          .color.match(/[\d.]+/g)!
          .slice(0, 3)
          .map(Number);
      const colors = [read(e), read(probe)];
      probe.remove();
      return colors;
    });
    const far = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));
    return Math.max(
      far((await paint(page, STEM)).color, letter!),
      far((await paint(page, SQUARE)).color, square!),
    );
  };
  expect(await difference()).toBeLessThan(6);
  await page.getByRole('switch', { name: 'Dark mode' }).click();
  await page.waitForTimeout(700);
  expect(await difference()).toBeLessThan(6);

  await page.setViewportSize({ width: 700, height: 900 });
  await expect
    .poll(() =>
      page.locator('.mark canvas').evaluate((e) => {
        const canvas = e as HTMLCanvasElement;
        return canvas.width / Math.min(devicePixelRatio, 2) - canvas.offsetWidth;
      }),
    )
    .toBeCloseTo(0, 0);
  expect((await paint(page, STEM)).amount).toBeGreaterThan(10);
});

test('with reduced motion the still logo stays', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.mark svg')).toHaveCSS('opacity', '1');
  await expect(page.locator('.mark canvas')).toBeHidden();
});

test('a vertical gesture that starts on the logo scrolls the page', async ({
  page,
  isMobile,
  browserName,
}) => {
  await page.goto('/');
  await expect(page.locator('.mark canvas')).toHaveCSS('touch-action', 'pan-y pinch-zoom');
  test.skip(!isMobile || browserName !== 'chromium', 'only Chromium can send a real gesture');
  await page.locator('.mark').scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  const [x, y] = await onPage(page, STEM);
  const session = await page.context().newCDPSession(page);
  await session.send('Input.synthesizeScrollGesture', { x, y, yDistance: -200, speed: 1200 });
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(before + 150);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the still logo stays', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.mark svg')).toHaveCSS('opacity', '1');
  });
});
