# jdcarranzas.github.io

## What it is

My portfolio: a static site built with [Astro](https://astro.build) and published on GitHub Pages at
<https://jdcarranzas.github.io>.

## Why

To show each project with its evidence: what was measured, how, and within which limits.

## How to run

You need `bash`, `git`, `docker` and [`just`](https://just.systems). On Windows, use Git Bash.

```bash
just serve          # http://localhost:8080
just serve drafts   # also with the finished pages of draft projects
```

## How it's tested

`just check` runs the same gates as CI, inside containers pinned by digest:

| Recipe          | What it checks                                                                                                                     |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `hygiene`       | Secrets (gitleaks), large files and README sections                                                                                |
| `format`        | Prettier                                                                                                                           |
| `lint`          | ESLint                                                                                                                             |
| `types`         | `astro check`, with strict TypeScript                                                                                              |
| `test`          | Unit tests (Vitest)                                                                                                                |
| `regression`    | Links, unfinished content, accessibility (axe and the Tab key), phone layout in WebKit and Chromium, and Lighthouse ≥ 95 on mobile |
| `private-names` | Names that must not be published, from a list outside the repo                                                                     |

A change reaches the site only if every gate passes on `main`. Links to other sites are checked once a week, in `links.yml`: a failure sends an email and stops nothing.

`just social` draws `public/social.png` again, the image that networks show with a link.

## Project status

In progress. The home, the project list, the six project pages, Research, How I work with AI, Now and About are ready. The site asks search engines not to index it until launch.
