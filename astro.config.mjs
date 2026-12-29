import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://jdcarranzas.github.io',
  // The timeline ends in the month of the build, also in the browser of who visits it later.
  vite: { define: { BUILD_DATE: JSON.stringify(new Date()) } },
});
