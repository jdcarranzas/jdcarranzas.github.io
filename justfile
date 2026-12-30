set shell := ["bash", "-euo", "pipefail", "-c"]

# Git Bash must not rewrite container paths such as /repo
export MSYS_NO_PATHCONV := "1"

image := "jdcarranzas-site"
root := justfile_directory()

# Everything CI runs before the build
check: hygiene format lint types test regression private-names

_image target:
    docker build --quiet --target {{ target }} --tag {{ image }}-{{ target }} . > /dev/null

hygiene: (_image "tools")
    docker run --rm -v '{{ root }}:/repo:ro' {{ image }}-tools bash scripts/hygiene.sh

format: (_image "tools")
    docker run --rm {{ image }}-tools pnpm format

# Fix the formatting in place
fmt: (_image "tools")
    docker run --rm -v '{{ root }}:/app' -v /app/node_modules {{ image }}-tools pnpm exec prettier --write .

lint: (_image "tools")
    docker run --rm {{ image }}-tools pnpm lint

types: (_image "tools")
    docker run --rm {{ image }}-tools pnpm types

test: (_image "tools")
    docker run --rm -v '{{ root }}/reports:/app/reports' {{ image }}-tools pnpm test

# With a draft, twice: the site as published, and with the finished drafts, which so pass the gates before they go live.
# Without drafts both sites are the same, and once is enough.
regression:
    if grep -Eq '"draft": *true' content/projects/*.json; then just _regression-drafts; else just _regression-published; fi

_regression-published: (_site "") (_on "" "pnpm test:site && pnpm lighthouse")

# Lighthouse measures the second one, which has every page.
_regression-drafts: (_site "") (_site "-drafts") (_on "" "pnpm test:site") (_on "-drafts" "pnpm test:site && pnpm lighthouse")

_site suffix:
    docker build --quiet --build-arg DRAFTS={{ suffix }} --tag {{ image }}{{ suffix }} . > /dev/null
    docker build --quiet --build-arg DRAFTS={{ suffix }} --target browsers --tag {{ image }}-browsers{{ suffix }} . > /dev/null

# The browsers share the server's network: Lighthouse only accepts plain HTTP on localhost
_on suffix command:
    server=$(docker run --rm -d {{ image }}{{ suffix }}); trap 'docker stop "$server" > /dev/null' EXIT; \
    docker run --rm --ipc=host --network "container:$server" {{ image }}-browsers{{ suffix }} sh -c '{{ command }}'

# Draw public/social.png again, after a change to its text or to the colors
social:
    docker build --quiet --target browsers --tag {{ image }}-browsers . > /dev/null
    docker run --rm --ipc=host -v '{{ root }}/public:/app/public' {{ image }}-browsers node scripts/social-image.mjs

private-names:
    bash scripts/private-names.sh

# Local preview at http://localhost:8080. `just serve drafts` includes the finished drafts
serve drafts="":
    docker build --build-arg DRAFTS={{ drafts }} --tag {{ image }}-serve .
    docker run --rm -p 8080:8080 {{ image }}-serve
