import { z } from 'astro/zod';

export const PILLARS = {
  ai: 'AI engineering',
  platform: 'Platform & quality',
  data: 'Data & statistics',
};

/** In the order of the filters. */
export const SKILLS = [
  'Evals',
  'Agents',
  'MCP',
  'Retrieval',
  'Mutation testing',
  'Terraform',
  'SLOs',
  'CI/CD',
  'Bayes',
  'Graphs',
  'Python',
  'R',
  'TypeScript',
  'Java',
] as const;

/** One file of content/projects/. Nothing is optional: what a project lacks is written as null. */
export const projectSchema = z.strictObject({
  title: z.string().min(1),
  order: z.int(),
  /** Without a page yet: listed, but not linked. */
  draft: z.boolean(),
  year: z.int(),
  pillar: z.enum(['ai', 'platform', 'data']),
  /** Quality profile. null: earlier work, which has no page and links to its repo. */
  profile: z.enum(['explore', 'tool', 'service']).nullable(),
  repo: z.url().nullable(),
  description: z.string().min(1),
  /** Card of the home. null: not featured. */
  card: z.strictObject({ tag: z.string().min(1), description: z.string().min(1) }).nullable(),
  figure: z.strictObject({ value: z.string().min(1), label: z.string().min(1) }).nullable(),
  /** The evidence of each skill. */
  skills: z.partialRecord(z.enum(SKILLS), z.string().min(1)),
});
export type Project = z.infer<typeof projectSchema>;

/** Where a project leads: its page, the repo of earlier work, or nowhere yet. */
export function projectHref(id: string, { draft, profile, repo }: Project): string | null {
  if (draft) return null;
  return profile ? `/projects/${id}/` : repo;
}

/** `CI/CD` is `ci-cd` in the address. */
export const skillSlug = (skill: string) => skill.toLowerCase().replace(/[^a-z]+/g, '-');
