import type { APIRoute } from 'astro';
import { getSheets } from '../lib/content';
import { MENU } from '../lib/nav';

/** Every page but the 404. A test compares it with the pages of the build. */
export const GET: APIRoute = async ({ site }) => {
  const sheets = (await getSheets()).map(({ id }) => `/projects/${id}/`);
  const urls = ['/', ...MENU.map(({ href }) => href), ...sheets]
    .map((path) => `<url><loc>${new URL(path, site)}</loc></url>`)
    .join('');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
