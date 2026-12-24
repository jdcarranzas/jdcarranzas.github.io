#!/usr/bin/env bash
# Same checks as the hygiene job of ci-standard; runs inside the `tools` image with the repo mounted at /repo.
set -euo pipefail
git config --global --add safe.directory /repo
cd /repo
git init -q /tmp/std
git -C /tmp/std fetch -q --depth 1 https://github.com/jdcarranzas/ci-standard v1
git -C /tmp/std checkout -q FETCH_HEAD
gitleaks git --redact --no-banner .
python3 /tmp/std/scripts/check_large_files.py .
python3 /tmp/std/scripts/check_readme.py .
test -f .gitignore
