#!/usr/bin/env bash
# Creates the GitHub release for the version in package.json, with that
# version's section of CHANGELOG.md as notes. Run it yourself from the repo
# root after pushing the version bump (needs the GitHub CLI, logged in):
#
#   ./scripts/release.sh
#
set -euo pipefail
cd "$(dirname "$0")/.."

version=$(node -p "require('./package.json').version")
tag="v$version"

if gh release view "$tag" >/dev/null 2>&1; then
  echo "Release $tag already exists."
  exit 0
fi

notes=$(awk -v v="$version" '
  $0 ~ "^## " v "( |$)" { on = 1; next }
  on && /^## / { exit }
  on { print }
' CHANGELOG.md)

if [ -z "$notes" ]; then
  echo "CHANGELOG.md has no section for $version." >&2
  exit 1
fi

title="$tag"
if [ "${1:-}" != "" ]; then title="$tag — $1"; fi

gh release create "$tag" --target main --title "$title" --notes "$notes"
echo "Created $tag."
