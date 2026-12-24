const { routes } = require('./tests/site/routes.ts');

const atLeast95 = ['error', { minScore: 0.95, aggregationMethod: 'median' }];

// Lighthouse defaults to its mobile profile. SEO enters at launch: noindex lowers it on purpose.
module.exports = {
  ci: {
    collect: {
      url: routes.map((route) => `http://localhost:8080${route}`),
      numberOfRuns: 3,
      settings: {
        chromeFlags: '--no-sandbox --headless=new',
        onlyCategories: ['performance', 'accessibility', 'best-practices'],
      },
    },
    assert: {
      assertions: {
        'categories:performance': atLeast95,
        'categories:accessibility': atLeast95,
        'categories:best-practices': atLeast95,
      },
    },
  },
};
