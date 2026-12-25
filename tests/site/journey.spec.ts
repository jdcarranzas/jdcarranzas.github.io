import { expect, test, type Page } from '@playwright/test';
import { touchingLabels } from './labels';
import { expectOnScreen, scroll, toTop } from './screen';

const tile = (page: Page, id: string) => page.locator('.tile', { has: page.locator(id) });
const button = (page: Page, id: string, name: string) =>
  tile(page, id).getByRole('button', { name, exact: true });
const map = (page: Page, name: string) => button(page, '#system-map', name);
const network = (page: Page, name: string) => button(page, '#network', name);
const key = (page: Page, name: string) => button(page, '#answer-key', name);
const pixels = (page: Page) =>
  page.locator('canvas').evaluate((e: HTMLCanvasElement) => e.toDataURL());
const detail = (page: Page) => page.locator('.detail.on');
const lit = (page: Page) =>
  page
    .locator('.piece.lit')
    .evaluateAll((all) => all.map((e) => e.id.replace('piece-', '')).sort());
/** What goes wrong: a native menu on the narrow drawing, buttons on the wide one. */
const breakIt = async (page: Page, name: string) => {
  const menu = page.getByRole('combobox', { name: 'what if…' });
  if (await menu.isVisible()) await menu.selectOption(name);
  else await map(page, name).click();
};

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'reduce') {
  await page.emulateMedia({ reducedMotion });
  await page.goto('/projects/journey-analytics/');
  await page.evaluate(() => document.fonts.ready);
}

test('three requests and three failures, each with its route', async ({ page }) => {
  await open(page);
  const engine = ['builder', 'explore', 'friction', 'hits', 'paths', 'tables'];
  const run = [...engine, 'config', 'history', 'reports'].sort();
  const check = [...engine, 'ci', 'synth'];
  const story = page.locator('.map-stories .on');
  expect(await lit(page)).toEqual(run);
  await map(page, 'check every number').click();
  expect(await lit(page)).toEqual([...check, 'golden', 'truth', 'verify'].sort());

  await breakIt(page, 'the data is dirty');
  expect(await lit(page)).toEqual(run);
  await expect(map(page, 'run a journey')).toHaveAttribute('aria-pressed', 'true');
  await expect(story).toContainText('123 duplicated rows');
  await breakIt(page, 'a formula is wrong');
  expect(await lit(page)).toEqual([...check, 'verify'].sort());
  await breakIt(page, 'a result changes by accident');
  expect(await lit(page)).toEqual([...check, 'golden'].sort());
  await expect(story).toContainText('fingerprint');
  await map(page, 'add a new journey').click();
  expect(await lit(page), 'nothing is wrong any more').toEqual(run);
  await expect(story).toContainText('the code doesn’t change');
});

test('texts fit at every width, and the labels of the network do not touch', async ({
  page,
  isMobile,
}) => {
  await open(page);
  for (const width of isMobile ? [360, 390, 700] : [1040, 1100, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const cut = await page
      .locator('.piece, .piece > *, .map-notes > span, .board, .board *, .details, .detail *')
      .evaluateAll((all) =>
        all
          .filter((e) => e.checkVisibility() && e.clientWidth > 1)
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => `${e.className} ${e.textContent}`),
      );
    expect(cut, `${width} px`).toEqual([]);
    await expect(page.locator('#network .place span')).toHaveCount(10);
    expect(await touchingLabels(page.locator('#network')), `${width} px`).toEqual([]);
    // Every line ends in the middle of its pages.
    const apart = await page.locator('#network').evaluate((e) => {
      const svg = [...e.querySelectorAll('svg')].find((one) => one.checkVisibility())!;
      const box = svg.getBoundingClientRect();
      const centers = [...e.querySelectorAll('.place i')].map((i) => {
        const { x, y, width, height } = i.getBoundingClientRect();
        return [x + width / 2, y + height / 2] as const;
      });
      const ends = [...svg.querySelectorAll('path')].flatMap((path) =>
        path
          .getAttribute('d')!
          .slice(1)
          .split('L')
          .map((end) => end.split(' ').map(Number) as [number, number]),
      );
      return Math.max(
        ...ends.map(([x, y]) =>
          Math.min(
            ...centers.map(([cx, cy]) =>
              Math.hypot(box.x + x * box.width - cx, box.y + y * box.height - cy),
            ),
          ),
        ),
      );
    });
    expect(apart, `${width} px`).toBeLessThan(2);
  }
});

test('the network moves by itself on screen, never with the map, and can be paused and reset', async ({
  page,
}) => {
  test.setTimeout(40_000);
  await open(page, 'no-preference');
  const moves = async () => {
    const before = await pixels(page);
    await page.waitForTimeout(300);
    return (await pixels(page)) !== before;
  };
  // Only the network on screen: the map is above.
  const alone = () =>
    page
      .locator('#system-map')
      .evaluate((e) => scrollTo(0, e.getBoundingClientRect().bottom + scrollY - 60));
  await toTop(page.locator('#system-map'));
  await expect(map(page, 'pause')).toBeVisible();
  await expect(network(page, 'play'), 'the map goes first').toBeAttached();
  expect(await moves(), 'the map moves').toBe(false);

  await alone();
  await expect(network(page, 'pause')).toBeVisible();
  await expect.poll(moves).toBe(true);
  await page.locator('#s06').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  expect(await moves(), 'off screen').toBe(false);
  await alone();
  await network(page, 'pause').click();
  await expect(network(page, 'play')).toBeVisible();
  expect(await moves(), 'paused').toBe(false);
  const some = await pixels(page);
  await network(page, 'reset').click();
  expect(await pixels(page)).not.toBe(some);
  const empty = await pixels(page);
  await network(page, 'reset').click();
  expect(await pixels(page), 'nothing left').toBe(empty);

  await network(page, 'play').click();
  await expect(map(page, 'play'), 'one toy at a time').toBeAttached();
  await expect.poll(moves).toBe(true);
  // What broke it on the canvas: a frame that changes the page.
  const changes = await page.evaluate(async () => {
    let count = 0;
    const observer = new MutationObserver((all) => (count += all.length));
    observer.observe(document, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    await new Promise((resolve) => setTimeout(resolve, 1000));
    observer.disconnect();
    return count;
  });
  expect(changes).toBe(0);
  expect(await moves()).toBe(true);
});

test('with reduced motion the network waits for somebody, and follows the theme', async ({
  page,
}) => {
  await open(page);
  await toTop(page.locator('#network-play'));
  await expect(network(page, 'play')).toBeVisible();
  const before = await pixels(page);
  await page.waitForTimeout(300);
  expect(await pixels(page)).toBe(before);
  await page.getByRole('switch', { name: 'Dark mode' }).click();
  await expect.poll(() => pixels(page)).not.toBe(before);
});

test('each of the 88 cells says what was hidden and what the engine said', async ({
  page,
  isMobile,
}) => {
  test.setTimeout(40_000);
  await open(page);
  await expect(page.locator('.cell')).toHaveCount(88);
  await expect(detail(page)).toContainText('A page that helps');
  const seen = new Set<string>();
  for (const [name, count] of [
    ['events', 23],
    ['homepage', 21],
    ['articles', 21],
    ['guide', 23],
  ] as const) {
    if (isMobile) await key(page, name).click();
    const cells = page.locator('.journey', { has: page.getByText(name, { exact: true }) });
    await expect(cells.locator('.cell')).toHaveCount(count);
    for (const cell of await cells.locator('.cell').all()) {
      await cell.click();
      await expect(cell).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.cell[aria-pressed="true"]')).toHaveCount(1);
      await expect(detail(page)).toHaveCount(1);
      const text = (await detail(page).textContent())!;
      expect(text).toContain(`${name} · `);
      expect(await cell.getAttribute('aria-label')).toBe(
        `${name}: ${await detail(page).locator('h2').textContent()}`,
      );
      for (const p of await detail(page).locator('p').all()) await expect(p).not.toBeEmpty();
      seen.add(text);
    }
  }
  expect(seen.size).toBe(88);
});

test('the check counts up to 88 on screen, and can be paused', async ({ page }) => {
  test.setTimeout(30_000);
  await open(page, 'no-preference');
  const found = page.locator('#found');
  await expect(found).toHaveText('88');
  await key(page, 'run the check').click();
  await expect(network(page, 'play'), 'one toy at a time').toBeAttached();
  await expect(page.locator('#answer-key .checking')).toBeVisible();
  await key(page, 'pause').click();
  const paused = Number(await found.textContent());
  expect(paused).toBeLessThan(88);
  await page.waitForTimeout(500);
  await expect(found).toHaveText(String(paused));
  await key(page, 'play').click();
  await expect(found).toHaveText('88', { timeout: 10_000 });
  await expect(key(page, 'run the check')).toBeVisible();
});

test('at 390 × 844, what is tapped and what changes share the screen, and nothing jumps', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile);
  test.setTimeout(60_000);
  await open(page);

  await toTop(map(page, 'run a journey'));
  let top = await scroll(page);
  const mapTop = (await page.locator('#system-map').boundingBox())!.y;
  const pieces = await page.locator('.piece').all();
  expect(pieces).toHaveLength(14);
  const menu = page.getByRole('combobox', { name: 'what if…' });
  for (const name of [
    'add a new journey',
    'check every number',
    'a formula is wrong',
    'a result changes by accident',
    'the data is dirty',
    'run a journey',
  ]) {
    if (/journey$|number/.test(name)) await map(page, name).click();
    else await menu.selectOption(name);
    const shown = [map(page, 'run a journey'), menu, page.locator('.map-stories .on'), ...pieces];
    await expectOnScreen(page, shown, name);
    expect((await page.locator('#system-map').boundingBox())!.y, name).toBe(mapTop);
    expect(await scroll(page), name).toBe(top);
  }

  await toTop(page.locator('#network-play'));
  for (const name of ['play', 'reset', 'pause']) {
    await network(page, name).click();
    await expectOnScreen(
      page,
      [
        page.locator('#network-play'),
        page.locator('#network-reset'),
        page.locator('#network'),
        tile(page, '#network').locator('.foot'),
      ],
      name,
    );
  }

  await toTop(page.locator('#answer-key .head'));
  top = await scroll(page);
  const bottom = (await page.locator('.details').boundingBox())!.y;
  for (const name of ['homepage', 'articles', 'guide', 'events']) {
    await key(page, name).click();
    const cells = await page.locator('.journey.on .cell').all();
    const always = [page.locator('#answer-key .head'), key(page, name), page.locator('.details')];
    await expectOnScreen(page, [...always, ...cells], name);
    for (const cell of cells) {
      const { width, height } = (await cell.boundingBox())!;
      expect(Math.min(width, height), name).toBeGreaterThanOrEqual(44);
    }
    // The first one, and the last one: the details share one place.
    for (const cell of [cells[0]!, cells.at(-1)!]) {
      await cell.click();
      await expectOnScreen(page, [...always, detail(page)], name);
      expect((await page.locator('.details').boundingBox())!.y, name).toBe(bottom);
      expect(await scroll(page), name).toBe(top);
    }
  }

  // The check and its counter.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await toTop(page.locator('#check'));
  await expectOnScreen(
    page,
    [
      page.locator('#check'),
      page.locator('#answer-key .head'),
      ...(await page.locator('.journey.on .cell').all()),
    ],
    'check',
  );
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the network is drawn and the 88 things can be read', async ({ page }) => {
    await page.goto('/projects/journey-analytics/');
    await expect(page.locator('#network path:visible').first()).toBeVisible();
    await expect(page.locator('#network .place')).toHaveCount(10);
    await expect(tile(page, '#network')).toContainText('observed goal rate 4.5% · 95% [4.1, 5.0]');
    await expect(tile(page, '#network')).toContainText('shows 10 pages and skips the others');
    for (const id of ['#network-play', '#check', '.picker .controls'])
      await expect(page.locator(id)).toBeHidden();
    await expect(page.locator('.detail:visible')).toHaveCount(88);
    const boxes = await page
      .locator('.detail')
      .evaluateAll((all) =>
        all.map((e) => e.getBoundingClientRect()).map((b) => [b.top, b.bottom]),
      );
    boxes.slice(1).forEach(([top], i) => expect(top).toBeGreaterThanOrEqual(boxes[i]![1]!));
  });
});
