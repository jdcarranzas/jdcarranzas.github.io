interface Profile {
  name: string;
  /** The opening of the home, also its description for search engines. */
  intro: string;
  github: string;
  email: string;
  cv: string | null;
  linkedin: string | null;
  status: string | null;
}

/** What is null is not shown. */
export const PROFILE: Profile = {
  name: 'Juan David Carranza-Sánchez',
  intro:
    'I build ML and AI systems end to end, and measure them before trusting them — Bayesian models, agent pipelines, platforms that survive a GameDay or a demo. Every decision leaves a trail: ADRs, evals, handoffs.',
  github: 'https://github.com/jdcarranzas',
  email: 'jdcarranzas@outlook.com',
  cv: null,
  linkedin: 'https://www.linkedin.com/in/jdcarranzas/',
  status: 'Senior Data Scientist at Blend360',
};
