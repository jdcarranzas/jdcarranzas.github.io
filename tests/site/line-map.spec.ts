import { expect, test, type Page } from '@playwright/test';
import { PAGES } from './line-pages';
import { SMALL, expectOnScreen, expectStops, scroll, toTop } from './screen';

// The narrow drawing of the map: a line with branches.
const tile = (page: Page) => page.locator('.tile', { has: page.locator('#system-map') });
const button = (page: Page, name: string) => tile(page).getByRole('button', { name, exact: true });
const story = (page: Page) => page.locator('.path.on .tale');
const dot = (page: Page) => page.locator('.traveller');
const position = (page: Page) => dot(page).evaluate((e) => (e as HTMLElement).style.transform);
const station = (page: Page, id: string) =>
  page.locator(`.path.on .stop [data-piece="${id}"]`).first();

for (const { slug, requests, pieces, long, order, faults } of PAGES)
  test.describe(slug, () => {
    async function open(page: Page, reducedMotion: 'reduce' | 'no-preference' = 'reduce') {
      await page.emulateMedia({ reducedMotion });
      await page.goto(`/projects/${slug}/`);
      await page.evaluate(() => document.fonts.ready);
      await toTop(button(page, requests[0]));
    }

    test('goes through the requests by itself, only on screen, until it is touched', async ({
      page,
    }) => {
      test.setTimeout(60_000);
      await open(page, 'no-preference');
      const moves = async () => {
        const before = await position(page);
        // Longer than its stop at a station.
        await page.waitForTimeout(700);
        return (await position(page)) !== before;
      };
      await expect.poll(moves, 'on screen').toBe(true);
      await page.locator('#s06').scrollIntoViewIfNeeded();
      await expectStops(moves);
      await toTop(button(page, requests[0]));
      await button(page, 'pause').click();
      expect(await moves(), 'paused').toBe(false);
      await button(page, 'play').click();
      await expect(button(page, requests[1]), 'the next request').toHaveAttribute(
        'aria-pressed',
        'true',
        { timeout: 20_000 },
      );
      // A tap on a piece holds the request, which is sent again and again.
      await page.locator('.path.on .stop [data-piece]').first().click();
      await expect(page.locator('.path.on .stop').last()).toHaveClass(/now/, { timeout: 20_000 });
      await expect(page.locator('.path.on .stop').first()).toHaveClass(/now/, { timeout: 5000 });
      await expect(button(page, requests[1])).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.why:visible')).toHaveCount(1);
    });

    test('the dot paints the line behind it, in order, and never covers a text', async ({
      page,
    }) => {
      test.setTimeout(30_000);
      await open(page, 'no-preference');
      await button(page, long).click();
      // Every frame, in the page.
      const trip = await page.evaluate(
        () =>
          new Promise<{ reached: string[]; covered: string[]; back: number; unpainted: number }>(
            (resolve) => {
              const path = document.querySelector('.path.on')!;
              const dot = document.querySelector('.traveller')!;
              const stops = [...path.querySelectorAll('.stop')];
              const texts = [...path.querySelectorAll('.stop :is(span, small)')];
              const reached: string[] = [];
              const covered = new Set<string>();
              let [back, unpainted, right] = [0, 0, 0];
              let last: Element | undefined;
              const look = () => {
                const a = dot.getBoundingClientRect();
                for (const text of texts) {
                  const b = text.getBoundingClientRect();
                  // The ring is 2 px wide.
                  if (
                    a.right + 2 > b.left &&
                    a.left < b.right &&
                    a.bottom + 2 > b.top &&
                    a.top - 2 < b.bottom
                  )
                    covered.add(text.textContent);
                }
                if (a.left < right) back++;
                right = a.left;
                const now = stops.find((stop) => stop.classList.contains('now'));
                if (now && now !== last) {
                  reached.push(now.querySelector<HTMLElement>('[data-piece]')!.dataset['piece']!);
                  last = now;
                  const i = stops.indexOf(now);
                  // All the legs up to here are painted, and none after it.
                  for (const leg of path.querySelectorAll<SVGPathElement>('.done[data-to]')) {
                    const painted = getComputedStyle(leg).visibility === 'visible';
                    if (painted !== Number(leg.dataset['to']) <= i) unpainted++;
                  }
                }
                if (now === stops.at(-1))
                  resolve({ reached, covered: [...covered], back, unpainted });
                else requestAnimationFrame(look);
              };
              look();
            },
          ),
      );
      expect(trip.reached.join(' ')).toBe(order);
      expect(trip.covered).toEqual([]);
      expect(trip.back, 'it comes back from the branches').toBeGreaterThan(5);
      expect(trip.unpainted).toBe(0);
    });

    test('with reduced motion there is no dot and the line is painted', async ({ page }) => {
      await open(page);
      await expect(dot(page)).toBeHidden();
      await expect(page.locator('#map-play')).toBeHidden();
      for (const name of requests) {
        await button(page, name).click();
        const state = await page.locator('.path.on').evaluate((e) => ({
          legs: [...e.querySelectorAll('.done')].filter(
            (leg) =>
              getComputedStyle(leg).visibility !== 'visible' ||
              getComputedStyle(leg).strokeDasharray !== 'none',
          ).length,
          stops: e.querySelectorAll('.stop:not(.lit)').length,
        }));
        expect(state, name).toEqual({ legs: 0, stops: 0 });
      }
    });

    test('each fault is set and taken away at its station, also with the keyboard', async ({
      page,
    }) => {
      await open(page);
      await expect(tile(page).getByRole('combobox')).toHaveCount(0);
      for (const [request, piece, text] of faults) {
        await button(page, request).click();
        const before = await story(page).textContent();
        await button(page, `break ${piece}`).click();
        await expect(story(page)).toContainText(text);
        await expect(page.locator('.path.on .stop.bad')).toHaveCount(1);
        await expect(page.locator('.path.on .break'), 'only how to fix it').toHaveCount(1);
        await button(page, `fix ${piece}`).click();
        await expect(story(page)).toHaveText(before!);
        await expect(button(page, request)).toHaveAttribute('aria-pressed', 'true');

        await button(page, `break ${piece}`).focus();
        await page.keyboard.press('Enter');
        await expect(button(page, `fix ${piece}`)).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(button(page, `break ${piece}`)).toBeFocused();
      }
      // Another request starts with everything working.
      await button(page, `break ${faults[0][1]}`)
        .or(button(page, `break ${faults[2][1]}`))
        .first()
        .click();
      await button(page, requests[1]).click();
      await expect(page.locator('.path.on :is(.bad, .skip, .fixes)')).toHaveCount(0);
    });

    test('every piece can be tapped, and its reason opens over the last stations until it is closed', async ({
      page,
    }) => {
      await open(page);
      const height = () => page.evaluate(() => document.documentElement.scrollHeight);
      const before = await height();
      const top = await scroll(page);
      for (const name of requests) {
        await button(page, name).click();
        const openers = page.locator('.path.on [data-piece]');
        const ids = await openers.evaluateAll((all) =>
          all.map((e) => (e as HTMLElement).dataset['piece']!),
        );
        expect(new Set(ids).size, name).toBe(pieces);
      }
      const rail = (await page.locator('.path.on .rail').boundingBox())!;
      const others = (await page.locator('.path.on .others').boundingBox())!;
      const close = button(page, 'close');
      const tops = new Set<number>();
      for (const one of await page.locator('.path.on .stop [data-piece]').all()) {
        await one.click();
        const why = page.locator(`#${await one.getAttribute('aria-controls')}`);
        await expect(why).toBeVisible();
        await expect(page.locator('.why:visible')).toHaveCount(1);
        await expect(story(page)).toBeHidden();
        await expect(one).toHaveAttribute('aria-expanded', 'true');
        for (const text of ['instead of', 'the price', 'written down in'])
          await expect(why).toContainText(text);
        const box = (await why.boundingBox())!;
        tops.add(box.y);
        // The first stations stay in view, and so do the pieces that are not on the path.
        expect(box.y).toBeGreaterThan(rail.y + 80);
        expect(box.y).toBeLessThan(rail.y + rail.height);
        expect(box.y + box.height).toBeLessThanOrEqual(others.y + 0.5);
        expect(await scroll(page)).toBe(top);
        expect(await height()).toBe(before);
        await close.click();
        await expect(page.locator('.why:visible')).toHaveCount(0);
        await expect(close).toBeHidden();
        await expect(story(page)).toBeVisible();
        await expect(one).toBeFocused();
      }
      expect(tops.size, 'always at the same place').toBe(1);
      // One that is not on the path, and closed again with the same button.
      const other = page.locator('.path.on .others button').first();
      await other.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('.why:visible')).toHaveCount(1);
      await page.keyboard.press('Enter');
      await expect(story(page)).toBeVisible();
      await page.keyboard.press('Enter');
      await button(page, 'close').focus();
      await page.keyboard.press('Enter');
      await expect(other).toBeFocused();
      expect(await height()).toBe(before);
    });

    for (const [width, screen] of [
      [390, 844],
      [360, 704],
    ] as const)
      test(`at ${width} × ${screen}, options, line and story share the screen, and nothing jumps`, async ({
        page,
      }) => {
        test.setTimeout(30_000);
        await page.setViewportSize({ width, height: screen });
        await open(page);
        const top = await scroll(page);
        const height = () => page.evaluate(() => document.documentElement.scrollHeight);
        const before = await height();
        const line = (await page.locator('#system-map').boundingBox())!.y;
        const states: [string, string?][] = [
          ...requests.map((name): [string] => [name]),
          ...faults.map(([request, piece]): [string, string] => [request, `break ${piece}`]),
        ];
        const check = async (when: string) => {
          const options = requests.map((name) => button(page, name));
          const stops = await page.locator('.path.on .stop').all();
          await expectOnScreen(page, [...options, ...stops], when, screen);
          const text = (await story(page).locator('p').boundingBox())!;
          // Whole at 844 px. At 704, its first two lines at least.
          const needed = screen === 844 ? text.height : 52;
          expect(text.y + needed, when).toBeLessThanOrEqual(screen);
          expect(await scroll(page), when).toBe(top);
          expect(await height(), when).toBe(before);
          expect((await page.locator('#system-map').boundingBox())!.y, when).toBe(line);

          const wrong = await tile(page).evaluate((e, small) => {
            const shown = [
              ...e.querySelectorAll<HTMLElement>('button, .stop :is(span, small)'),
            ].filter((one) => one.checkVisibility({ visibilityProperty: true }));
            const edge = e.getBoundingClientRect().right - 18;
            const buttons = shown.filter((one) => one.matches('button'));
            const boxes = buttons.map((one) => one.getBoundingClientRect());
            const over = (a: DOMRect, b: DOMRect) =>
              a.left + 0.5 < b.right &&
              b.left + 0.5 < a.right &&
              a.top + 0.5 < b.bottom &&
              b.top + 0.5 < a.bottom;
            return [
              ...buttons
                .filter((one, i) => {
                  const least = one.matches(small) ? 24 : 44;
                  return boxes[i]!.width < least || boxes[i]!.height < least;
                })
                .map((one) => `small: ${one.textContent}`),
              ...buttons
                .filter((_, i) => boxes.some((box, j) => j !== i && over(box, boxes[i]!)))
                .map((one) => `under another: ${one.textContent}`),
              ...shown
                .filter(
                  (one) =>
                    (one.scrollWidth > one.clientWidth + 1 && one.clientWidth > 0) ||
                    (one.matches('.stop *') && one.getBoundingClientRect().right > edge + 0.5),
                )
                .map((one) => `cut: ${one.textContent}`),
              ...[...e.querySelectorAll('.path.on .stop')].flatMap((stop) => {
                const button = stop.querySelector('.break span')?.getBoundingClientRect();
                return button
                  ? [...stop.querySelectorAll('[data-piece] > *')]
                      .filter((text) => {
                        const range = document.createRange();
                        range.selectNodeContents(text);
                        return range.getBoundingClientRect().right > button.left - 4;
                      })
                      .map((text) => `touches its button: ${text.textContent}`)
                  : [];
              }),
            ];
          }, SMALL);
          expect(wrong, when).toEqual([]);
        };
        for (const [request, fault] of states) {
          await button(page, request).click();
          if (fault) await button(page, fault).click();
          await check(fault ?? request);
          // The other ways to fail of the same piece.
          for (const one of (await page.locator('.path.on .cases button').all()).slice(1)) {
            const name = (await one.textContent())!.trim();
            await button(page, name).click();
            await expect(button(page, name)).toHaveAttribute('aria-pressed', 'true');
            await check(name);
          }
        }
      });

    test('presses of 400 ms work while the dot moves', async ({ page }) => {
      test.setTimeout(30_000);
      await open(page, 'no-preference');
      const [request, piece] = faults[2];
      await button(page, request).click({ delay: 400 });
      await button(page, `break ${piece}`).click({ delay: 400 });
      await expect(button(page, `fix ${piece}`)).toBeVisible();
      await page.locator('.path.on .stop [data-piece]').first().click({ delay: 400 });
      await expect(page.locator('.why:visible')).toHaveCount(1);
      await button(page, 'close').click({ delay: 400 });
      await expect(page.locator('.why:visible')).toHaveCount(0);
      await button(page, `fix ${piece}`).click({ delay: 400 });
      await expect(button(page, `break ${piece}`)).toBeVisible();
      await button(page, 'pause').click({ delay: 400 });
      await expect(button(page, 'play')).toBeVisible();
    });

    test.describe('without JavaScript', () => {
      test.use({ javaScriptEnabled: false });
      test('the first line is painted and every reason can be read', async ({ page }) => {
        await page.goto(`/projects/${slug}/`);
        await expect(page.locator('.path:visible .rail')).toHaveCount(1);
        await expect(page.locator('.path.on .stop.lit')).toHaveCount(9);
        // A vertical line has no width: for Playwright it is never visible.
        const line = page.locator('.path.on .done').first();
        await expect(line).toHaveCSS('visibility', 'visible');
        await expect(line).toHaveCSS('stroke-dasharray', 'none');
        await expect(story(page)).toBeVisible();
        await expect(page.locator('.why:visible')).toHaveCount(pieces);
        for (const id of ['.traveller', '.path.on .break', '.close', '.map-tip', '#map-hint'])
          await expect(page.locator(id).first(), id).toBeHidden();
        const boxes = await page
          .locator('.path.on .tale, .system-map .why')
          .evaluateAll((all) =>
            all.map((e) => e.getBoundingClientRect()).map(({ top, bottom }) => [top, bottom]),
          );
        boxes.slice(1).forEach(([top], i) => expect(top).toBeGreaterThanOrEqual(boxes[i]![1]!));
      });
    });
  });

test('AI News Agent: with the model down the run stops, and with an archive or a source down it goes on', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projects/ai-news-agent/');
  await button(page, 'break any LLM').click();
  await expect(page.locator('.path.on .cases button')).toHaveText([
    'one reply is garbled',
    'the model is down',
  ]);
  await expect(station(page, 'out')).toBeVisible();
  await button(page, 'the model is down').click();
  await expect(story(page)).toContainText('The run stops');
  await expect(page.locator('.path.on .stop [data-piece="out"]')).toHaveCount(0);
  await button(page, 'fix any LLM').click();
  for (const piece of ['3 public sources', 'MCP server']) {
    await button(page, `break ${piece}`).click();
    await expect(station(page, 'out')).toBeVisible();
    await button(page, `fix ${piece}`).click();
  }
});

test('Siembra Futuro: Gemini fails in three ways, and without a key it is not called', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projects/siembra-futuro/');
  await button(page, 'break Gemini Flash').click();
  const cases = page.locator('.path.on .cases button');
  await expect(cases).toHaveText(['changes one word', 'takes over 3 s', 'has no key']);
  await button(page, 'has no key').focus();
  await page.keyboard.press('Enter');
  await expect(button(page, 'has no key')).toBeFocused();
  await expect(station(page, 'gemini')).toContainText('no key, no call');
  await expect(page.locator('.path.on .stop.skip')).not.toHaveClass(/lit/);
  await expect(page.locator('.path.on .rail .off')).toHaveCount(1);
  await expect(story(page)).toContainText('nothing is broken');
  // Neither the timeline nor the schools ask the AI.
  for (const request of ['timeline', 'schools']) {
    await button(page, request).click();
    await expect(page.locator('.path.on .stop [data-piece="gemini"]')).toHaveCount(0);
    await expect(page.locator('.path.on .others [data-piece="gemini"]')).toBeVisible();
  }
});
