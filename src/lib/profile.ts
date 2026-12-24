interface Profile {
  github: string;
  cv: string | null;
  linkedin: string | null;
  status: string | null;
}

/** What is null is not shown. */
export const PROFILE: Profile = {
  github: 'https://github.com/jdcarranzas',
  cv: null,
  linkedin: 'https://www.linkedin.com/in/jdcarranzas/',
  status: 'Senior Data Scientist at Blend360',
};
