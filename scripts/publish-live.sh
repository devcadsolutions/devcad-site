#!/usr/bin/env bash
# Builds the site and pushes the static files to the `live` branch.
# A push to `live` runs .github/workflows/deploy-vps.yml, which puts it on devcad.tech.
#
# Usage: scripts/publish-live.sh            (build and publish)
#        scripts/publish-live.sh --dry-run  (build and commit locally, don't push)
set -euo pipefail

cd "$(dirname "$0")/.."
DRY_RUN=0
[ "${1:-}" = "--dry-run" ] && DRY_RUN=1

if [ -n "$(git status --porcelain)" ]; then
  echo "Commit or stash your changes first, so the live site matches a commit." >&2
  exit 1
fi

SRC_SHA=$(git rev-parse --short HEAD)
SRC_BRANCH=$(git rev-parse --abbrev-ref HEAD)
REMOTE_URL=$(git remote get-url origin)

NEXT_PUBLIC_BASE_PATH="" NEXT_PUBLIC_SITE_URL="https://devcad.tech" npm run build

WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
cp -R out/. "$WORK/"
mkdir -p "$WORK/.github/workflows"
cp .github/workflows/deploy-vps.yml "$WORK/.github/workflows/"

cd "$WORK"
git init -q -b live
git add -A
git -c user.name="$(git -C "$OLDPWD" config user.name || echo devcad)" \
    -c user.email="$(git -C "$OLDPWD" config user.email || echo devcad@localhost)" \
    commit -q -m "Static build of $SRC_BRANCH@$SRC_SHA for devcad.tech"

if [ "$DRY_RUN" = 1 ]; then
  echo "Dry run: built $SRC_BRANCH@$SRC_SHA, not pushed."
  exit 0
fi

git push -q -f "$REMOTE_URL" live
echo "Pushed $SRC_BRANCH@$SRC_SHA to live. Watch the 'Deploy devcad.tech to VPS' run in GitHub Actions."
