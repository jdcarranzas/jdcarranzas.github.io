#!/usr/bin/env bash
# Fails if a private name appears in the files or the commits of this repo.
# The CI log is public: it says where a name is, never which one.
# List: one name per line, in the PRIVATE_NAMES secret (CI) or .privado/names.txt (local).
set -euo pipefail
shopt -s inherit_errexit # a git error inside $(...) must stop the check, not pass it
export LC_ALL=C.UTF-8

list=${PRIVATE_NAMES:-$(cat .privado/names.txt 2>/dev/null || true)}
mapfile -t names < <(printf '%s\n' "$list" | tr -d '\r' | sed -E 's/^[[:space:]]+|[[:space:]]+$//g' | sed '/^$/d')

if [ "${#names[@]}" -eq 0 ]; then
  if [ "${GITHUB_REF:-}" = "refs/heads/main" ]; then
    echo "::error::The PRIVATE_NAMES secret is missing: nothing was checked"
    exit 1
  fi
  echo "::warning::No list of private names: nothing was checked"
  exit 0
fi

has_name() { grep -qiF -f <(printf '%s\n' "${names[@]}") <<<"$1"; }
none_is_ok() { "$@" || [ $? -eq 1 ]; } # grep exits 1 when there are no matches

files=$(
  for name in "${names[@]}"; do
    none_is_ok git -c core.quotepath=off grep --untracked -liF -e "$name"
  done
  git -c core.quotepath=off ls-files --cached --others --exclude-standard |
    none_is_ok grep -iF -f <(printf '%s\n' "${names[@]}")
)
commits=$(
  for name in "${names[@]}"; do
    git log --all --format=%h --abbrev=12 -i -F --grep="$name"
    git log --all --format=%h --abbrev=12 -i -S"$name"
    git log --all --format=%h --abbrev=12 -- ":(icase)*$name*"
  done
)

found=0
while IFS= read -r file; do
  [ -n "$file" ] || continue
  found=1
  if has_name "$file"; then file="(a path that contains the name; not shown)"; fi
  echo "::error::Private name in file: $file"
done < <(sort -u <<<"$files")
while IFS= read -r commit; do
  [ -n "$commit" ] || continue
  found=1
  echo "::error::Private name in commit: $commit"
done < <(sort -u <<<"$commits")

[ "$found" -eq 0 ] && echo "private names: none found (${#names[@]} checked)"
exit "$found"
