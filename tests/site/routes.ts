import { globSync } from 'node:fs';

/** Every page of the build, so that a new page enters the checks by itself. */
export const routes = globSync('**/*.html', { cwd: 'dist' })
  .map((file) => '/' + file.replace(/(^|\/)index\.html$/, '$1'))
  .sort();

if (routes.length === 0) throw new Error('No pages in dist/: run the build first');
