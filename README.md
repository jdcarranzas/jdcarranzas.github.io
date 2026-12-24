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

| Recipe          | What it checks                                                                                |
| --------------- | --------------------------------------------------------------------------------------------- |
| `hygiene`       | Secrets (gitleaks), large files and README sections                                           |
| `format`        | Prettier                                                                                      |
| `lint`          | ESLint                                                                                        |
| `types`         | `astro check`, with strict TypeScript                                                         |
| `test`          | Unit tests (Vitest)                                                                           |
| `regression`    | Links, unfinished content, phone layout in WebKit and Chromium, and Lighthouse ≥ 95 on mobile |
| `private-names` | Names that must not be published, from a list outside the repo                                |

A change reaches the site only if every gate passes on `main`.

## Project status

In progress. The home, the project list and the first project page are ready; the page is a draft until I approve its text. The site asks search engines not to index it until launch.
