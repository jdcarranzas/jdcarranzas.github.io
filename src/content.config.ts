import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { projectSchema } from './lib/projects';

export const collections = {
  projects: defineCollection({
    loader: glob({ base: './content/projects', pattern: '*.json' }),
    schema: projectSchema,
  }),
};
