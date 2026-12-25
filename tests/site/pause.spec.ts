import { expect, test } from '@playwright/test';
import { toTop } from './screen';

// WebKit drops the click when the text of the button is written again between press and release.
for (const { name, route, button, starts = false } of [
  { name: 'the map of Siembra Futuro', route: 'siembra-futuro', button: '#map-play' },
  { name: 'the map of Journey Analytics', route: 'journey-analytics', button: '#map-play' },
  { name: 'the map of AI News Agent', route: 'ai-news-agent', button: '#map-play' },
  { name: 'the graders', route: 'siembra-futuro', button: '#grade', starts: true },
  { name: 'the check', route: 'journey-analytics', button: '#check', starts: true },
  { name: 'the network', route: 'journey-analytics', button: '#network-play' },
  { name: 'the change', route: '/how-i-work-with-ai/', button: '#flow-play' },
])
  test(`${name} pauses with a press of 400 ms`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(route.startsWith('/') ? route : `/projects/${route}/`);
    await page.evaluate(() => document.fonts.ready);
    const play = page.locator(button);
    await toTop(play);
    if (starts) await play.click();
    await expect(play).toHaveText('pause');
    await play.click({ delay: 400 });
    await expect(play).toHaveText('play', { timeout: 1000 });
  });
