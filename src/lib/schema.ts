import { PROFILE } from './profile';
import type { Project } from './projects';
import { jobs } from './timeline';

/** What the pages say to search engines, in the vocabulary of schema.org. */
const url = (path: string) => new URL(path, import.meta.env.SITE).href;
const me = { '@type': 'Person', '@id': url('/#me'), name: PROFILE.name, url: url('/') };
const job = jobs.at(-1)!;

export const person = {
  '@context': 'https://schema.org',
  ...me,
  jobTitle: job.title,
  worksFor: { '@type': 'Organization', name: job.place },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Universidad Nacional de Colombia' },
  sameAs: [PROFILE.github, PROFILE.linkedin].filter(Boolean),
};

/** Without a public repo it is a work, not source code. */
export const projectSchemaOf = (id: string, { title, description, repo }: Project) => ({
  '@context': 'https://schema.org',
  '@type': repo ? 'SoftwareSourceCode' : 'CreativeWork',
  name: title,
  description,
  url: url(`/projects/${id}/`),
  author: me,
  ...(repo && { codeRepository: repo }),
});

export const article = {
  '@context': 'https://schema.org',
  '@type': 'ScholarlyArticle',
  headline: 'Bayesian Cointegrated Panels in Digital Marketing',
  author: [me, { '@type': 'Person', name: 'Juan Sosa' }],
  datePublished: '2025',
  isPartOf: {
    '@type': 'PublicationIssue',
    issueNumber: '2',
    isPartOf: {
      '@type': 'PublicationVolume',
      volumeNumber: '20',
      isPartOf: { '@type': 'Periodical', name: 'Model Assisted Statistics and Applications' },
    },
  },
  pagination: '93–109',
  sameAs: ['https://doi.org/10.1177/15741699251336026', 'https://arxiv.org/abs/2408.14012'],
};
