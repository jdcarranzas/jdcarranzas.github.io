import type { APIRoute } from 'astro';
import { getProjects } from '../lib/content';
import { MENU } from '../lib/nav';
import { PROFILE } from '../lib/profile';
import { projectHref } from '../lib/projects';

/** The site in one page of plain text, for language models: https://llmstxt.org */
export const GET: APIRoute = async ({ site }) => {
  const link = (name: string, href: string) => `- [${name}](${new URL(href, site)})`;
  const projects = (await getProjects()).flatMap(({ id, data }) => {
    const href = projectHref(id, data);
    return href ? [`${link(data.title, href)}: ${data.description}`] : [];
  });
  return new Response(
    [
      `# ${PROFILE.name}`,
      `> ${PROFILE.intro}`,
      `## Projects\n\n${projects.join('\n')}`,
      `## Pages\n\n${MENU.map(({ label, href }) => link(label, href)).join('\n')}`,
    ].join('\n\n') + '\n',
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
};
