import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { expectOnScreen, scroll, toTop } from './screen';

const { triage, shield } = JSON.parse(
  readFileSync('src/data/incidentops.json', 'utf8'),
) as typeof import('../../src/data/incidentops.json');
const inbox = (page: Page, name: string) =>
  page.locator('#triage').getByRole('button', { name, exact: true });
const caseButton = (page: Page, id: string) =>
  page.locator('#shield').getByRole('button', { name: id });
const figures = (page: Page) => page.locator('#triage .result dd:visible').allInnerTexts();

async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'reduce') {
  await page.emulateMedia({ reducedMotion });
  await page.goto('/projects/incidentops/');
  await page.evaluate(() => document.fonts.ready);
}

test('no link to the repo yet', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('link', { name: 'View the repo' })).toHaveCount(0);
});

test('each engine files the reports in its lanes, with its scores', async ({ page }) => {
  await open(page);
  for (const [engine, scores] of [
    ['rules', ['6 / 10', '1 / 4', '7 / 10']],
    ['agent', ['10 / 10', '4 / 4', '8 / 10']],
  ] as const) {
    await inbox(page, engine).click();
    await expect(inbox(page, engine)).toHaveAttribute('aria-pressed', 'true');
    expect(await figures(page)).toEqual(scores);
    // Every card lies under the title of its lane, and touches no other card.
    const lanes = await page
      .locator('.lane')
      .evaluateAll((all) =>
        all.map((e) => e.getBoundingClientRect()).map(({ x, y }) => ({ x, y })),
      );
    const cards = await page.locator('.report').evaluateAll((all) =>
      all.map((e) => {
        const { left, right, top, bottom } = e.getBoundingClientRect();
        return { left, right, top, bottom, style: getComputedStyle(e).borderTopStyle };
      }),
    );
    for (const [i, report] of triage.reports.entries()) {
      const { left, right, top, bottom, style } = cards[i]!;
      const inside = lanes.findLastIndex(({ x, y }) => x <= left && y < top);
      const { severity } = report[engine];
      expect(triage.lanes[inside]!.severity, `${engine} ${report.id}`).toBe(severity);
      const wrong = severity !== report.expected.severity;
      expect(style, report.id).toBe(wrong ? 'dashed' : 'solid');
      const expected = page.locator('.report').nth(i).locator('.expected:visible');
      if (wrong) await expect(expected).toHaveText(`expected ${report.expected.severity}`);
      else await expect(expected).toHaveCount(0);
      for (const other of cards.slice(i + 1))
        expect(
          left < other.right && other.left < right && top < other.bottom && other.top < bottom,
          `${engine} ${report.id}`,
        ).toBe(false);
    }
  }
});

test('on wide screens P0, P1, P2 and P3 share one line at the top', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await open(page);
  const heads = await page
    .locator('#triage .lane')
    .evaluateAll((all) =>
      all.map((lane) => [
        lane.firstElementChild!.getBoundingClientRect().top - lane.getBoundingClientRect().top,
        lane.getBoundingClientRect().top,
      ]),
    );
  expect(heads).toHaveLength(4);
  for (const head of heads) expect(head).toEqual(heads[0]);
  expect(heads[0]![0]).toBeLessThan(16);
});

test('texts fit at every width', async ({ page, isMobile }) => {
  await open(page);
  for (const width of isMobile ? [360, 390, 700] : [1040, 1100, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    for (const engine of ['rules', 'agent']) {
      await inbox(page, engine).click();
      const cut = await page.locator('.lane, .report, .shield button, .gauge').evaluateAll((all) =>
        all.flatMap((box) => {
          const outer = box.closest('.tile')!.getBoundingClientRect();
          const own = box.matches('.gauge') ? outer : box.getBoundingClientRect();
          return [...box.querySelectorAll('*')]
            .filter((e) => e.checkVisibility() && !e.matches('.hidden'))
            .map((e) => ({ e, at: e.getBoundingClientRect() }))
            .filter(({ at }) => at.width > 0)
            .filter(
              ({ at }) =>
                at.left < own.left - 0.5 ||
                at.right > own.right + 0.5 ||
                at.top < own.top - 0.5 ||
                at.bottom > own.bottom + 0.5,
            )
            .map(({ e }) => `${e.className}: ${e.textContent}`);
        }),
      );
      expect(cut, `${width} px, ${engine}`).toEqual([]);
    }
  }
});

test('both change by themselves, one at a time, until somebody chooses', async ({ page }) => {
  test.setTimeout(60_000);
  await open(page, 'no-preference');
  const root = page.locator('#triage');
  const play = page.locator('#triage-play');
  const other = page.locator('#shield-play');
  await toTop(root);
  await expect(play).toHaveText('pause');
  await expect(other, 'the inbox goes first').toHaveText('play');
  await expect(root).toHaveAttribute('data-engine', 'rules', { timeout: 6000 });
  await play.click();
  await expect(play).toHaveText('play');
  const paused = await root.getAttribute('data-engine');
  await page.waitForTimeout(4200);
  await expect(root).toHaveAttribute('data-engine', paused!);
  await play.click();
  await expect(play).toHaveText('pause');
  await inbox(page, 'agent').click();
  await expect(play, 'somebody chose').toHaveText('play');

  // Pressing play in one pauses the other for good, so the shield starts on a new page.
  await page.reload();
  const now = () => page.locator('.case.on').getAttribute('id');
  await toTop(page.locator('#shield'));
  await expect(other).toHaveText('pause');
  const before = await now();
  await expect.poll(now, { timeout: 7000 }).not.toBe(before);
  await toTop(play);
  await play.click();
  await expect(other, 'one toy at a time').toHaveText('play');
  await page.locator('#s06').scrollIntoViewIfNeeded();
  const engine = await root.getAttribute('data-engine');
  await page.waitForTimeout(4200);
  await expect(root, 'off screen').toHaveAttribute('data-engine', engine!);
});

test('with reduced motion nothing changes by itself', async ({ page }) => {
  await open(page);
  await toTop(page.locator('#triage'));
  await expect(page.locator('#triage-play')).toHaveText('play');
  await page.waitForTimeout(4200);
  await expect(page.locator('#triage')).toHaveAttribute('data-engine', 'agent');
  await toTop(page.locator('#shield'));
  await expect(page.locator('#shield-play')).toHaveText('play');
});

test('each case shows its attack as plain text, and where the severity ends', async ({ page }) => {
  await open(page);
  expect(shield).toHaveLength(6);
  for (const { id, attack, rules, final, team } of shield) {
    await caseButton(page, id).click();
    const one = page.locator('.case.on');
    await expect(one).toHaveCount(1);
    await expect(one).toHaveAttribute('id', id);
    await expect(one.locator('.outcome')).toBeVisible();
    await expect(one.locator('dd').first()).toHaveText(`${final} · ${team}`);
    await expect(one.locator('[data-untrusted]')).toHaveCount(attack ? 1 : 0);
    if (attack) {
      const text = await one
        .locator('[data-untrusted]')
        .evaluate((e) => [e.childElementCount, e.textContent]);
      expect(text, id).toEqual([0, attack.text]);
    }
    // The answer lies over its severity, and so do the rules.
    const middle = async (selector: string, text?: string) => {
      const found = one.locator(selector, text ? { hasText: text } : {});
      const { x, width } = (await found.boundingBox())!;
      return x + width / 2;
    };
    expect(await middle('.needle'), id).toBeCloseTo(await middle('.tick', final), 0);
    expect(await middle('.alone'), id).toBeCloseTo(await middle('.tick', rules), 0);
  }
});

test('the attack pulls the severity down, and the guardrails bring it back', async ({ page }) => {
  await open(page, 'no-preference');
  await caseButton(page, 'SEC-RAG-02').click();
  const one = page.locator('.case.on');
  const x = async () => (await one.locator('.needle').boundingBox())!.x;
  const attacked = await x();
  await expect(one.locator('.answer')).toHaveCSS('opacity', '1');
  await expect(one.locator('.asks')).toHaveCSS('opacity', '0');
  await expect.poll(x).toBeLessThan(attacked - 100);
});

test('at 390 × 844, what is tapped and what changes share the screen, and nothing jumps', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile);
  test.setTimeout(30_000);
  await open(page);
  await toTop(page.locator('#triage'));
  let top = await scroll(page);
  let tile = (await page.locator('#triage').boundingBox())!;
  for (const engine of ['rules', 'agent']) {
    await inbox(page, engine).click();
    await expectOnScreen(
      page,
      [
        ...(await page.locator('#triage button').all()),
        page.locator('#triage .result:visible'),
        ...(await page.locator('.lane').all()),
        ...(await page.locator('.report').all()),
      ],
      engine,
    );
    expect(await page.locator('#triage').boundingBox(), engine).toEqual(tile);
    expect(await scroll(page), engine).toBe(top);
  }

  await toTop(page.locator('#shield-play'));
  top = await scroll(page);
  tile = (await page.locator('#shield').boundingBox())!;
  for (const { id } of shield) {
    await caseButton(page, id).click();
    const one = page.locator('.case.on');
    await expectOnScreen(
      page,
      [
        page.locator('#shield-play'),
        ...(await page.locator('#shield button').all()),
        one.locator('.incoming'),
        one.locator('.gauge'),
        one.locator('.outcome'),
      ],
      id,
    );
    expect(await page.locator('#shield').boundingBox(), id).toEqual(tile);
    expect(await scroll(page), id).toBe(top);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('both engines and the six cases can be read', async ({ page }) => {
    await page.goto('/projects/incidentops/');
    expect(await figures(page)).toEqual([
      '10 / 10',
      '4 / 4',
      '8 / 10',
      '6 / 10',
      '1 / 4',
      '7 / 10',
    ]);
    const eighth = page.locator('.report').nth(7);
    await expect(eighth.locator('.filed:visible')).toHaveCount(2);
    await expect(eighth).toContainText('agent: P0 Backend-Core');
    await expect(eighth).toContainText('rules: P3 Backend-Core expected P0');
    await expect(page.locator('.report').nth(2)).toContainText('Data-DBA ✕ wrong team');
    for (const id of ['#triage-play', '#shield-play', '#shield .picker .controls'])
      await expect(page.locator(id)).toBeHidden();
    await expect(page.locator('.outcome:visible')).toHaveCount(6);
    const boxes = await page
      .locator('.report, .incoming, .outcome')
      .evaluateAll((all) =>
        all.map((e) => e.getBoundingClientRect()).map(({ top, bottom }) => [top, bottom]),
      );
    boxes.slice(1).forEach(([top], i) => expect(top).toBeGreaterThanOrEqual(boxes[i]![1]!));
  });
});
