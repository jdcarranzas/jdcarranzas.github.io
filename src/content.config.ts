import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { projectSchema } from './lib/projects';

export const collections = {
  projects: defineCollection({
    loader: glob({ base: './content/projects', pattern: '*.json' }),
    schema: projectSchema,
  }),
  /** One file, content/now.md, with the date of its last change. */
  now: defineCollection({
    loader: glob({ base: './content', pattern: 'now.md' }),
    schema: z.strictObject({ updated: z.date() }),
  }),
};
