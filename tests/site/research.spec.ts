import { expect, test, type Page } from '@playwright/test';
import { expectOnScreen, scroll, toTop } from './screen';

const NAMES = ['your guess', 'how sure you are', 'visitors', 'sign-ups'];
const slider = (page: Page, name: string) => page.getByRole('slider', { name, exact: true });
const value = (page: Page, key: string) => page.locator(`#belief [data-value="${key}"]`);
const story = (page: Page) => page.locator('#belief-story');
const drag = (page: Page, name: string, to: number) =>
  slider(page, name).evaluate((e, to) => {
    (e as HTMLInputElement).value = String(to);
    e.dispatchEvent(new Event('input', { bubbles: true }));
  }, to);

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'reduce') {
  await page.emulateMedia({ reducedMotion });
  await page.goto('/research/');
  await page.evaluate(() => document.fonts.ready);
}

test('fewer visitors take the sign-ups with them, also halfway through a drag', async ({
  page,
}) => {
  await open(page, 'no-preference');
  const at = (name: string) => slider(page, name).evaluate((e) => (e as HTMLInputElement).value);
  await drag(page, 'visitors', 6.4);
  expect(Number(await at('sign-ups'))).toBeCloseTo(6.4, 2);
  await expect(value(page, 'visitors')).toHaveText('6');
  await expect(value(page, 'signUps')).toHaveText('6');
  await expect(story(page)).toContainText('6 of 6 visitors');
  // Up again before letting go: the sign-ups stay where they were, between two values.
  await drag(page, 'visitors', 30.3);
  expect(Number(await at('sign-ups'))).toBeCloseTo(6.4, 2);
  await slider(page, 'visitors').dispatchEvent('change');
  await expect(slider(page, 'visitors')).toHaveValue('30');
  await expect(slider(page, 'sign-ups')).toHaveValue('6');
  await expect(slider(page, 'sign-ups')).toHaveAttribute('aria-valuetext', '6');
});

test('while dragged, the curves follow the thumb and the words use the nearest value', async ({
  page,
}) => {
  await open(page, 'no-preference');
  const drawn = () => page.locator('#belief-curves').innerHTML();
  await drag(page, 'your guess', 41);
  const before = await drawn();
  await expect(value(page, 'guess')).toHaveText('40%');
  const words = await story(page).textContent();
  await drag(page, 'your guess', 42);
  expect(await drawn()).not.toBe(before);
  await expect(story(page)).toHaveText(words!);
  await slider(page, 'your guess').dispatchEvent('change');
  await expect(slider(page, 'your guess')).toHaveValue('40');
});

test('keys, buttons and the ends', async ({ page }) => {
  await open(page);
  const curves = page.locator('#belief-curves');
  await expect(curves).toHaveAttribute('aria-label', /interval from 21% to 54%/);
  await page.getByRole('button', { name: '+1 signs up' }).click();
  await expect(story(page)).toContainText('10 of 21 visitors');
  await page.getByRole('button', { name: '+1 leaves' }).click();
  await expect(story(page)).toContainText('10 of 22 visitors');
  await slider(page, 'visitors').press('Home');
  await expect(story(page)).toContainText('No visitors yet');
  await expect(slider(page, 'sign-ups')).toHaveValue('0');
  await slider(page, 'visitors').press('End');
  await slider(page, 'sign-ups').press('End');
  await expect(story(page)).toContainText('100 of 100 visitors');
  await page.getByRole('button', { name: '+1 signs up' }).click();
  await expect(value(page, 'visitors')).toHaveText('100');
  await slider(page, 'your guess').press('ArrowRight');
  await expect(value(page, 'guess')).toHaveText('25%');
  await page.getByRole('button', { name: 'reset' }).click();
  await expect(story(page)).toContainText('You guessed 20%. Then 9 of 20');
  await expect(curves).toHaveAttribute('aria-label', /interval from 21% to 54%/);
});

test('the hundred intervals tell which ones miss, not only with color', async ({ page }) => {
  await open(page);
  const toy = page.locator('#coverage');
  for (const [weeks, run, right] of [
    [30, 'short-run effects', 35],
    [300, 'short-run effects', 94],
    [100, 'long-run leash', 98],
  ] as const) {
    await toy.getByRole('button', { name: `${weeks} weeks` }).click();
    await toy.getByRole('button', { name: run }).click();
    await expect(toy.locator('p')).toContainText(`right ${right} times out of 100`);
    await expect(toy.getByRole('img')).toHaveAttribute('aria-label', new RegExp(`, ${right} of`));
    const marks = await toy
      .locator('.row > span')
      .evaluateAll((all) => all.filter((e) => getComputedStyle(e, '::after').content !== 'none'));
    expect(marks).toHaveLength(100 - right);
  }
});

for (const [width, screen] of [
  [390, 844],
  [360, 704],
] as const)
  test(`at ${width} × ${screen}, controls and result share the screen, and nothing jumps`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile);
    await page.setViewportSize({ width, height: screen });
    await open(page);
    const parts = ['.chart', '#belief-story', '.weights', '.buttons', '.sliders'].map((part) =>
      page.locator(`#belief ${part}`),
    );
    await toTop(parts[0]!);
    const top = await scroll(page);
    const place = (await parts[4]!.boundingBox())!.y;
    const check = async (when: string) => {
      await expectOnScreen(page, parts, when, screen);
      expect((await parts[4]!.boundingBox())!.y, when).toBe(place);
    };
    for (const visitors of ['End', 'Home'])
      for (const name of NAMES)
        for (const key of name === 'visitors' ? [visitors] : ['Home', 'End']) {
          await slider(page, name).press(key);
          await check(`${visitors}, ${name}, ${key}`);
        }
    expect(await scroll(page)).toBe(top);

    const toy = page.locator('#coverage');
    await toTop(toy);
    const { height } = (await toy.boundingBox())!;
    for (const name of ['100 weeks', 'long-run leash', '30 weeks']) {
      await toy.getByRole('button', { name }).click();
      await expectOnScreen(
        page,
        [toy.locator('.choices'), toy.locator('.intervals'), toy.locator('p')],
        name,
        screen,
      );
      expect((await toy.boundingBox())!.height).toBe(height);
    }
  });

test('the buttons never sit on the title of the toy', async ({ page, isMobile }) => {
  await open(page);
  for (const width of isMobile ? [844] : [768, 960, 1025, 1200, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: isMobile ? 390 : 900 });
    const [title, buttons] = await Promise.all(
      ['h2', '.buttons'].map(
        async (part) => (await page.locator(`#belief ${part}`).boundingBox())!,
      ),
    );
    const apart = title!.x + title!.width <= buttons!.x || title!.y + title!.height <= buttons!.y;
    expect(apart, `at ${width} px`).toBe(true);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('both examples can be read', async ({ page }) => {
    await page.goto('/research/');
    await expect(story(page)).toContainText('between 21% and 54%');
    await expect(value(page, 'visitors')).toBeVisible();
    await expect(page.getByText('how sure you are', { exact: true })).toBeVisible();
    await expect(page.locator('#coverage p')).toContainText('right 35 times');
    await expect(page.getByRole('slider')).toHaveCount(0);
  });
});
