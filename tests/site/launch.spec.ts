import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { routes } from './routes';

const SITE = 'https://jdcarranzas.github.io';
const pages = routes.filter((route) => route !== '/404.html');

test('the sitemap has every page but the 404, and robots.txt leads to it', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  expect(urls.sort()).toEqual(pages.map((route) => SITE + route).sort());
  expect(await (await request.get('/robots.txt')).text()).toContain(`${SITE}/sitemap.xml`);
});

test('llms.txt links to every page', async ({ request }) => {
  const text = await (await request.get('/llms.txt')).text();
  for (const route of pages.filter((route) => route !== '/'))
    expect(text).toContain(`(${SITE}${route})`);
});

test('every page has its own title and description, its address and the image', async ({
  page,
  request,
}) => {
  const seen = { titles: new Set(), descriptions: new Set() };
  const content = (name: string) => page.locator(`meta[${name}]`).getAttribute('content');
  for (const route of pages) {
    await page.goto(route);
    const title = await page.title();
    const description = await content('name="description"');
    seen.titles.add(title);
    seen.descriptions.add(description);
    expect(await content('property="og:title"'), route).toBe(title);
    expect(await content('property="og:description"'), route).toBe(description);
    expect(await content('property="og:url"'), route).toBe(SITE + route);
    expect(await content('property="og:image"'), route).toBe(`${SITE}/social.png`);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', SITE + route);
  }
  expect(seen.titles.size).toBe(pages.length);
  expect(seen.descriptions.size).toBe(pages.length);
  const png = await (await request.get('/social.png')).body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});

test('the person, each project and the article have structured data', async ({ page }) => {
  for (const route of pages) {
    await page.goto(route);
    const found = await page.locator('script[type="application/ld+json"]').allTextContents();
    const types = found.map((text) => JSON.parse(text)['@type']);
    if (route === '/') expect(types).toEqual(['Person']);
    else if (route === '/research/') expect(types).toEqual(['ScholarlyArticle']);
    else if (/^\/projects\/./.test(route))
      expect(['SoftwareSourceCode', 'CreativeWork'], route).toContain(types[0]);
    else expect(types, route).toEqual([]);
  }
});

/** Without the only agreed exception: care, patience and breaks in the title of the home, on dark (Juan, 2026-12-29). */
async function violations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.flatMap(({ id, nodes }) =>
    nodes
      .filter(({ html }) => !(id === 'color-contrast' && html.includes('class="key"')))
      .map(({ target }) => `${id}: ${target}`),
  );
}

for (const route of routes) {
  for (const [name, width] of [
    ['desktop', 1440],
    ['phone', 390],
  ] as const)
    for (const theme of ['dark', 'light'])
      test(`${route} has no accessibility violations on a ${name}, in ${theme}`, async ({
        page,
      }) => {
        test.setTimeout(30_000);
        await page.setViewportSize({ width, height: 844 });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
        await page.goto(route);
        expect(await violations(page)).toEqual([]);
      });

  test(`${route} can be walked with the Tab key, always in sight`, async ({ page }) => {
    test.setTimeout(30_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(route);
    // A group of radio buttons is one stop: the chosen one.
    const expected = await page.evaluate(() => {
      const all = document.querySelectorAll<HTMLElement>(
        'a[href], button, input, select, textarea, summary, [tabindex]',
      );
      const stops = [...all].filter(
        (e) =>
          e.tabIndex >= 0 &&
          !e.matches(':disabled, [type="radio"]:not(:checked)') &&
          e.checkVisibility({ visibilityProperty: true }),
      );
      stops.forEach((e, i) => e.setAttribute('data-stop', String(i)));
      return stops.length;
    });
    const reached = new Set<string>();
    const hidden: string[] = [];
    for (let i = 0; i < expected; i++) {
      await page.keyboard.press('Tab');
      const { stop, seen, html } = await page.evaluate(() => {
        const e = document.activeElement!;
        const { left, top, width, height } = e.getBoundingClientRect();
        // Its middle is on screen, and neither the header nor anything else covers it.
        const over = document.elementFromPoint(left + width / 2, top + height / 2);
        const label = e.closest('label') ?? document.querySelector(`label[for="${e.id}"]`);
        return {
          stop: e.getAttribute('data-stop'),
          seen: Boolean(over && (e.contains(over) || over.contains(e) || label?.contains(over))),
          html: e.outerHTML.slice(0, 100),
        };
      });
      if (stop) reached.add(stop);
      if (!seen) hidden.push(html);
    }
    expect(reached.size, 'every control is reached').toBe(expected);
    expect(hidden, 'focused but out of sight').toEqual([]);
  });
}

for (const route of ['/', '/projects/keycloak-e2e/'])
  test(`${route} prints in light on white, with the bars of its charts`, async ({ page }) => {
    await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' });
    await page.goto(route);
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
    await expect(page.locator('.halo').first()).toHaveCSS('text-shadow', 'none');
    await expect(page.locator('main')).toHaveCSS('print-color-adjust', 'exact');
    expect(await violations(page)).toEqual([]);
  });
