import { expect, test, type Locator, type Page } from '@playwright/test';

const SIEMBRA = '/projects/siembra-futuro/';
const tile = (page: Page, id: string) => page.locator('.tile', { has: page.locator(id) });
const evals = (page: Page) => tile(page, '#evals');
const life = (page: Page) => tile(page, '#life');
const button = (inside: Locator, name: string) => inside.getByRole('button', { name, exact: true });
const patch = (page: Page, n: number) => page.locator('.patch').nth(n - 1);
const detail = (page: Page) => page.locator('.detail:visible');
const slider = (page: Page) => page.getByRole('slider', { name: 'age of the child' });
const day = async (page: Page) => Number(await slider(page).inputValue());
const scroll = (page: Page) => page.evaluate(() => scrollY);
/** Leaves the top of a control right under the header. */
const toTop = (one: Locator) =>
  one.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 80));

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'reduce') {
  await page.emulateMedia({ reducedMotion });
  await page.goto(SIEMBRA);
  await page.evaluate(() => document.fonts.ready);
}
async function expectOnScreen(page: Page, all: Locator[], when: string) {
  const header = (await page.locator('header').first().boundingBox())!;
  for (const one of all) {
    const { y, height } = (await one.boundingBox())!;
    expect(y, `${when}: ${one}`).toBeGreaterThanOrEqual(header.y + header.height);
    expect(y + height, `${when}: ${one}`).toBeLessThanOrEqual(844);
  }
}

test('the totals wait until somebody asks for the planted ones', async ({ page }) => {
  await open(page);
  const totals = page.locator('.totals dd');
  const texts = () => totals.evaluateAll((all) => all.map((e) => (e as HTMLElement).innerText));
  const clean = async () => (await texts()).map((text) => text.replace(/[\s·]+/g, ' ').trim());
  expect(await clean()).toEqual(['?', '?', '?']);
  await expect(detail(page)).not.toContainText('planted defect', { useInnerText: true });

  await button(evals(page), 'show the planted 6').click();
  expect(await clean()).toEqual(['4 of 6', '6 of 6 1 false alarm', '1 of 6 1 false alarm']);
  await expect(detail(page)).toContainText('patch 18 · planted defect', { useInnerText: true });
  await expect(evals(page).locator('.stories .answer')).toBeVisible();
  await button(evals(page), 'hide the planted').click();
  expect(await clean()).toEqual(['?', '?', '?']);
});

test('every patch opens with its task, its five scores and what happened', async ({ page }) => {
  test.setTimeout(30_000);
  await open(page);
  await expect(page.locator('.patch')).toHaveCount(26);
  await expect(page.locator('.patch .ungraded')).toHaveCount(14);
  for (let n = 1; n <= 26; n++) {
    await patch(page, n).click();
    await expect(patch(page, n)).toHaveAttribute('aria-pressed', 'true');
    await expect(detail(page)).toHaveCount(1);
    await expect(detail(page)).toHaveAttribute('id', `patch-${n}`);
    await expect(detail(page).locator('dd')).toHaveCount(5);
    await expect(detail(page).locator('p')).not.toBeEmpty();
  }
  await expect(patch(page, 26)).toHaveAccessibleName(/Split very long.*person: not graded/);
});

test('the graders run on screen, can be paused, and the map waits', async ({ page }) => {
  test.setTimeout(30_000);
  await open(page, 'no-preference');
  const pending = page.locator('.evals .pending');
  await expect(button(tile(page, '#system-map'), 'pause')).toBeAttached();
  await button(evals(page), 'run the graders').click();
  await expect(button(tile(page, '#system-map'), 'play'), 'one toy at a time').toBeAttached();
  await button(evals(page), 'pause').click();
  const left = await pending.count();
  expect(left).toBeGreaterThan(0);
  await page.waitForTimeout(500);
  await expect(pending, 'paused').toHaveCount(left);

  await button(evals(page), 'play').click();
  await page.locator('#s06').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const away = await pending.count();
  await page.waitForTimeout(500);
  await expect(pending, 'off screen').toHaveCount(away);
  await page.locator('.board').scrollIntoViewIfNeeded();
  await expect(pending).toHaveCount(0, { timeout: 10_000 });
  await expect(button(evals(page), 'run the graders')).toBeVisible();
});

test('a life goes by itself, one frame at a time, until 20 years', async ({ page }) => {
  test.setTimeout(60_000);
  await open(page, 'no-preference');
  await expect(slider(page), 'it waits for somebody').toHaveValue('6575');
  await page.locator('#life').scrollIntoViewIfNeeded();
  await button(life(page), 'play').click();
  await expect(button(tile(page, '#system-map'), 'play'), 'one toy at a time').toBeAttached();
  await page.locator('#life').scrollIntoViewIfNeeded();
  await expect.poll(() => day(page), 'from birth').toBeLessThan(2000);
  // The thumb and the line move together.
  const apart = await page.evaluate(async () => {
    const input = document.querySelector<HTMLInputElement>('#age')!;
    const line = document.querySelector<HTMLElement>('#life')!;
    let worst = 0;
    const seen = new Set<string>();
    for (let i = 0; i < 20; i++) {
      await new Promise(requestAnimationFrame);
      seen.add(input.value);
      worst = Math.max(
        worst,
        Math.abs(Number(line.style.getPropertyValue('--p')) * 7305 - Number(input.value)),
      );
    }
    return { worst, places: seen.size };
  });
  expect(apart.worst).toBeLessThan(0.02);
  expect(apart.places, 'it moves in every frame').toBeGreaterThan(10);

  await page.locator('#s06').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const away = await day(page);
  await page.waitForTimeout(400);
  expect(await day(page), 'off screen').toBe(away);
  await page.locator('#life').scrollIntoViewIfNeeded();
  await button(life(page), 'pause').click();
  await page.waitForTimeout(400);
  const paused = await day(page);
  expect(paused % 1, 'on a whole day').toBe(0);
  await page.waitForTimeout(300);
  expect(await day(page), 'paused').toBe(paused);

  await slider(page).focus();
  await page.keyboard.press('End');
  await page.keyboard.press('PageDown');
  await expect.poll(() => day(page)).toBe(7305 - 365);
  await button(life(page), 'play').click();
  await page.locator('#life').scrollIntoViewIfNeeded();
  await expect.poll(() => day(page), 'the end').toBe(7305);
  await expect(button(life(page), 'play')).toBeVisible();
});

test('stops, keys and the registered sex', async ({ page }) => {
  await open(page);
  const states = () =>
    page
      .locator('#life li:not(.service) .status')
      .evaluateAll((all) => all.filter((e) => e.checkVisibility({ visibilityProperty: true })))
      .then((all) => all.length);
  for (const [stop, age] of [
    ['27 days', '27 days'],
    ['32 days', '32 days'],
    ['7', '7 years'],
    ['14', '14 years'],
    ['16', '16 years'],
    ['18', '18 years'],
  ] as const) {
    await button(life(page), stop).click();
    await expect(button(life(page), stop)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#age-now')).toHaveText(age);
    await expect(page.locator('#life-story')).toContainText(`At ${age}, `);
  }
  expect(await states()).toBe(8);
  await slider(page).focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider(page), 'one day').toHaveAttribute('aria-valuetext', '18 years, day 6,576');

  const military = page.locator('#life li', { hasText: 'Military status' });
  await expect(military).toBeVisible();
  const height = (await page.locator('#life').boundingBox())!.height;
  await button(life(page), 'male').click();
  await expect(button(life(page), 'female')).toBeVisible();
  for (const key of ['Home', 'End']) {
    await page.locator('#age').press(key);
    await expect(military).toBeHidden();
    expect(await states()).toBe(7);
  }
  expect((await page.locator('#life').boundingBox())!.height, 'nothing moves').toBe(height);
});

test('texts fit in both toys', async ({ page, isMobile }) => {
  await open(page);
  await button(evals(page), 'show the planted 6').click();
  for (const width of isMobile ? [360, 390, 700] : [1040, 1100, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const cut = await page.locator('.board, .board *, #life, #life li *').evaluateAll((all) =>
      all
        .filter((e) => e.checkVisibility() && e.clientWidth > 1 && !e.matches('.totals dt'))
        .filter((e) => e.scrollWidth > e.clientWidth + 1)
        .map((e) => `${e.className} ${e.textContent}`),
    );
    expect(cut, `${width} px`).toEqual([]);
  }
});

test('at 390 × 844, what is tapped and what changes share the screen, and nothing jumps', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile);
  test.setTimeout(60_000);
  await open(page);

  await toTop(page.locator('#reveal'));
  let top = await scroll(page);
  const tall = (await evals(page).boundingBox())!.height;
  const board = (await page.locator('.board').boundingBox())!.y;
  for (const name of ['show the planted 6', 'hide the planted']) {
    await button(evals(page), name).click();
    await expectOnScreen(
      page,
      [page.locator('#reveal'), page.locator('.totals'), patch(page, 1), patch(page, 26)],
      name,
    );
    expect((await page.locator('.board').boundingBox())!.y, name).toBe(board);
  }
  for (let n = 1; n <= 26; n++) {
    await patch(page, n).click();
    const when = `patch ${n}`;
    await expectOnScreen(
      page,
      [page.locator('#reveal'), page.locator('.totals'), patch(page, 1), patch(page, 26)],
      when,
    );
    await expectOnScreen(page, [patch(page, n), detail(page)], when);
    // Right below its row.
    const cell = (await patch(page, n).boundingBox())!;
    const { y } = (await detail(page).boundingBox())!;
    expect(cell.width, when).toBeGreaterThanOrEqual(44);
    expect(cell.height, when).toBeGreaterThanOrEqual(44);
    expect(y - cell.y - cell.height, when).toBeGreaterThanOrEqual(0);
    expect(y - cell.y - cell.height, when).toBeLessThan(10);
    expect((await evals(page).boundingBox())!.height, when).toBe(tall);
    expect(await scroll(page), when).toBe(top);
  }

  await toTop(button(life(page), '27 days'));
  top = await scroll(page);
  const rows = await page.locator('#life li').all();
  expect(rows).toHaveLength(10);
  const age = (await page.locator('.age').boundingBox())!.y;
  for (const stop of ['27 days', '32 days', '7', '14', '16', '18', 'male', 'play']) {
    if (stop !== 'play') await button(life(page), stop).click();
    const when = `life, ${stop}`;
    await expectOnScreen(
      page,
      [
        button(life(page), '27 days'),
        page.locator('#life-story'),
        ...rows,
        slider(page),
        page.locator('#age-now'),
      ],
      when,
    );
    expect((await page.locator('.age').boundingBox())!.y, when).toBe(age);
    expect(await scroll(page), when).toBe(top);
  }

  // On a shorter screen, the age stays while the rules go by.
  await page.setViewportSize({ width: 390, height: 600 });
  await toTop(rows[0]!);
  await expect(slider(page)).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#age-now')).toBeInViewport({ ratio: 1 });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every patch, the totals and the rules at 18 can be read', async ({ page }) => {
    await page.goto(SIEMBRA);
    await expect(detail(page)).toHaveCount(26);
    await expect(page.locator('.totals .question').first()).toBeHidden();
    await expect(page.locator('.totals')).toContainText('4 of 6');
    await expect(page.locator('.totals .answer').first()).toBeVisible();
    const lines = await page
      .locator('.totals :is(dt, dd)')
      .evaluateAll((all) =>
        all.map((e) => e.getBoundingClientRect()).map(({ x, top, bottom }) => ({ x, top, bottom })),
      );
    lines.forEach((a, i) =>
      lines.slice(i + 1).forEach((b) => {
        if (a.x === b.x)
          expect(b.top, 'totals do not overlap').toBeGreaterThanOrEqual(a.bottom - 1);
      }),
    );
    await expect(page.locator('#grade')).toBeHidden();
    await expect(page.locator('#age')).toBeHidden();
    await expect(page.locator('#life-story')).toContainText('At 18 years, two things are due now');
    await expect(page.locator('#life li:visible')).toHaveCount(10);
  });
});
