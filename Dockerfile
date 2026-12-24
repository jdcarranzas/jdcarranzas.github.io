# Targets: `tools` runs the gates, `browsers` tests the served site, and the last stage serves dist/.
FROM ghcr.io/gitleaks/gitleaks:v8.30.1@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f AS gitleaks

FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS source
ENV ASTRO_TELEMETRY_DISABLED=1
RUN npm install -g pnpm@12.30.1
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .

FROM source AS tools
RUN apk add --no-cache bash git python3
COPY --from=gitleaks /usr/bin/gitleaks /usr/local/bin/gitleaks

FROM source AS build
# Not empty: also builds the finished pages of draft projects, to test and preview them
ARG DRAFTS=
RUN pnpm build

# The version matches @playwright/test in package.json.
FROM mcr.microsoft.com/playwright:v1.66.1-noble@sha256:6e51ecafc37cbc4a35e851b5610767561f89e7f0de7d2e91032b74a24f854199 AS browsers
RUN npm install -g pnpm@12.30.1 \
  && ln -s /ms-playwright/chromium-*/chrome-linux64/chrome /usr/local/bin/chrome
ENV CHROME_PATH=/usr/local/bin/chrome
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
COPY --from=build /app/dist ./dist
ARG DRAFTS=
ENV DRAFTS=$DRAFTS

FROM nginxinc/nginx-unprivileged:mainline-alpine-slim@sha256:a8cb0f33d51fa107c96fd2bd3a71aaf564ec131e9d2bdf8700944f0ed8b170d7
# deploy publishes this folder: nginx's own sample pages must not be in it
USER root
RUN rm -rf /usr/share/nginx/html/*
USER 101
COPY --from=build /app/dist /usr/share/nginx/html
