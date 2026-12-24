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

# The browsers share the server's network: Lighthouse only accepts plain HTTP on localhost
regression: (_image "browsers")
    docker build --quiet --tag {{ image }} . > /dev/null
    server=$(docker run --rm -d {{ image }}); trap 'docker stop "$server" > /dev/null' EXIT; \
    docker run --rm --ipc=host --network "container:$server" {{ image }}-browsers sh -c 'pnpm test:site && pnpm lighthouse'

private-names:
    bash scripts/private-names.sh

# Local preview at http://localhost:8080
serve:
    docker build --tag {{ image }} .
    docker run --rm -p 8080:8080 {{ image }}
