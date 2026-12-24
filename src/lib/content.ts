import { existsSync } from 'node:fs';
import { getCollection } from 'astro:content';

/** Projects in order. With DRAFTS set, a draft whose page is already written counts as published: that is how it is tested and previewed. */
export async function getProjects() {
  const projects = await getCollection('projects');
  return projects
    .sort((a, b) => a.data.order - b.data.order)
    .map((project) =>
      process.env['DRAFTS'] && existsSync(`src/sheets/${project.id}.astro`)
        ? { ...project, data: { ...project.data, draft: false } }
        : project,
    );
}

/** Projects with a page of their own. */
export const getSheets = async () =>
  (await getProjects()).filter(({ data }) => data.profile && !data.draft);
