import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { expectOnScreen, scroll, toTop } from './screen';

const { golden } = JSON.parse(
  readFileSync('src/data/ai-news-agent.json', 'utf8'),
) as typeof import('../../src/data/ai-news-agent.json');
const round = golden.round.map(({ case: i, why }) => ({ ...golden.cases[i]!, why }));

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

test('a headline tells its score, its trap, and what happens to it', async ({ page }) => {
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
      page.locator('#cut-story'),
      ...(screen === 844 ? [lanes, page.locator('#cutoff .detail.on')] : []),
    ];
    await slider(page).focus();
    await page.keyboard.press('Home');
    for (let cutoff = 1; cutoff <= 10; cutoff++) {
      await expect(page.locator('#cut-now')).toHaveText(String(cutoff));
      await expectOnScreen(page, seen, `${cutoff}`, screen);
      expect((await lanes.boundingBox())!.y).toBe(place);
      await page.keyboard.press('ArrowRight');
    }
    for (let i = 0; i < 30; i++) {
      const box = (await headline(page, i).boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(24);
      expect(box.height).toBeGreaterThanOrEqual(24);
      await headline(page, i).dispatchEvent('click');
      await expectOnScreen(page, seen, `headline ${i}`, screen);
      expect((await lanes.boundingBox())!.y).toBe(place);
    }
    expect(await scroll(page)).toBe(top);
    // One row per score.
    const rows = await page
      .locator('#cutoff .lane')
      .evaluateAll((all) =>
        all.map(
          (lane) =>
            new Set([...lane.querySelectorAll('.cell')].map((e) => e.getBoundingClientRect().top))
              .size,
        ),
      );
    expect(Math.max(...rows)).toBe(1);
    const cut = await page
      .locator('#cutoff *')
      .evaluateAll((all) =>
        all
          .filter((e) => e.clientWidth > 1 && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.className || e.textContent),
      );
    expect(cut).toEqual([]);
  });

const game = (page: Page) => page.locator('#beat');
const press = (page: Page, name: string) =>
  game(page).getByRole('button', { name, exact: true }).click();

test('beat the filter: says who was right each time, and who won', async ({ page, isMobile }) => {
  test.setTimeout(30_000);
  const said = game(page).getByRole('status');
  const you = game(page).getByRole('img', { name: /^you/ });
  const filter = game(page).getByRole('img', { name: /^the filter/ });
  for (const width of isMobile ? [390, 360] : [1280, 1025]) {
    await page.setViewportSize({ width, height: 844 });
    await open(page);
    for (const [plays, title, count] of [
      [round.map(({ relevant }) => relevant), 'You 8, the filter 7', 'you beat the filter'],
      [round.map(({ relevant }) => !relevant), 'You 0, the filter 7', 'the filter wins'],
    ] as const) {
      const { height } = (await game(page).boundingBox())!;
      for (const [i, one] of round.entries()) {
        await expect(game(page).getByRole('heading')).toHaveText(one.title);
        await press(page, plays[i] ? 'Let it in' : 'Leave it out');
        const mine = plays[i] === one.relevant ? 'right' : 'wrong';
        await expect(said).toContainText(`You were ${mine}. The filter scored it ${one.score}`);
        await expect(said).toContainText(one.why);
        const cell = you.locator('i').nth(i);
        await expect(cell).toHaveClass(mine === 'right' ? /hit/ : /wrong/);
        // Not only the color tells an error.
        const mark = await cell.evaluate((e) => getComputedStyle(e, '::before').content);
        expect(mark.includes('✕')).toBe(mine === 'wrong');
        const cut = await game(page).evaluate((e) => {
          const { right } = e.closest('.tile')!.getBoundingClientRect();
          return [...e.querySelectorAll('.tallies *, .answers *, dd, dt, h2')]
            .filter(
              (one) =>
                one.scrollWidth > one.clientWidth + 1 ||
                one.getBoundingClientRect().right > right + 0.5,
            )
            .map((one) => one.outerHTML);
        });
        expect(cut).toEqual([]);
        expect((await game(page).boundingBox())!.height, 'nothing jumps').toBeCloseTo(height, 0);
        await press(page, i === 7 ? 'See who won' : 'Next headline');
      }
      await expect(game(page).getByRole('heading')).toHaveText(title);
      await expect(said).toContainText(`${title}: ${count}.`);
      await expect(filter).toHaveAccessibleName('the filter: 7 right of 8');
      await expect(filter.locator('.wrong')).toHaveCount(1);
      if (plays[0]) await press(page, 'Play again');
    }
    await press(page, 'See all 30');
    await expect(page.locator('#cutoff')).toBeInViewport();
  }
});

test('beat the filter can be played with the keyboard alone', async ({ page }) => {
  await open(page);
  await game(page).getByRole('button', { name: 'Leave it out' }).focus();
  for (let i = 0; i < 8; i++) {
    // Leave it out; then the focus is on the button that goes on.
    await page.keyboard.press('Enter');
    const next = game(page).getByRole('button', { name: /Next headline|See who won/ });
    await expect(next).toBeFocused();
    await page.keyboard.press('Enter');
    if (i < 7) await game(page).getByRole('button', { name: 'Leave it out' }).focus();
  }
  await expect(game(page).getByRole('status')).toContainText('the filter wins');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the figures, the story and every headline can be read', async ({ page }) => {
    await page.goto('/projects/ai-news-agent/');
    await expect(figure(page, 'f1')).toHaveText('0.968');
    await expect(page.locator('#cut-story')).toBeVisible();
    await expect(page.locator('#cutoff .detail:visible')).toHaveCount(30);
    await expect(slider(page)).toBeHidden();
    await expect(page.locator('#beat')).toBeHidden();
    await expect(page.getByText('Beat the filter')).toBeHidden();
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
