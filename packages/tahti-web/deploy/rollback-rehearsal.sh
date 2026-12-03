#!/usr/bin/env bash
# Rehearse an SPA rollback without touching production.
#
# deploy-vimage.sh rsyncs a fresh build over the live bundle and keeps no copy
# of the previous one, so a rollback is "deploy an older ref". This script
# proves that path works: it builds an older ref in a throwaway worktree with
# the production profile, runs the same checks the deploy runs, and prints the
# exact commands to roll back for real. It never contacts the deploy host.
#
# Usage (from the repo root):
#   packages/tahti-web/deploy/rollback-rehearsal.sh [<ref>]            # dry run: print the plan
#   packages/tahti-web/deploy/rollback-rehearsal.sh [<ref>] --apply    # build the ref and check it
#
# <ref> defaults to the commit before HEAD on the current branch's tahti-web
# history (git log -2 -- packages/tahti-web).
#
# Env: REHEARSAL_DIR (default: a temp dir, removed afterwards)

set -euo pipefail

REF=""
APPLY=0
for arg in "$@"; do
  case "$arg" in
    --apply) APPLY=1 ;;
    -h | --help)
      sed -n 2,19p "$0"
      exit 0
      ;;
    -*)
      echo "unknown option: $arg" >&2
      exit 2
      ;;
    *) REF="$arg" ;;
  esac
done

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$REPO_ROOT"

if [[ -z "$REF" ]]; then
  REF="$(git log -2 --format=%H -- packages/tahti-web | tail -1)"
fi
if ! git rev-parse --verify --quiet "${REF}^{commit}" >/dev/null; then
  echo "error: unknown ref: $REF" >&2
  exit 2
fi
SHA="$(git rev-parse --short "$REF")"
CURRENT="$(git rev-parse --short HEAD)"

echo "Rollback rehearsal"
echo "  current: $CURRENT"
echo "  target:  $SHA ($(git log -1 --format=%s "$REF"))"
echo
echo "Real rollback, on a machine with the deploy host's SSH access:"
echo "  git fetch origin && git checkout $SHA"
echo "  TAHTI_WEB_DEPLOY_PROFILE=prod ./packages/tahti-web/deploy/deploy-vimage.sh"
echo "  git checkout -    # then fix forward on the branch"
echo "Smoke checks at the end of the deploy confirm / and /tahti-api answer 200."

if [[ "$APPLY" != 1 ]]; then
  echo
  echo "dry-run: would build $SHA in a temporary worktree and check dist/index.html and that dist/map is absent. Pass --apply to run it."
  exit 0
fi

WORKDIR="${REHEARSAL_DIR:-$(mktemp -d)}"
cleanup() {
  git worktree remove --force "$WORKDIR/tree" >/dev/null 2>&1 || true
  [[ -z "${REHEARSAL_DIR:-}" ]] && rm -rf "$WORKDIR"
}
trap cleanup EXIT

START=$SECONDS
echo
echo "==> Checking out $SHA into $WORKDIR/tree"
git worktree add --detach "$WORKDIR/tree" "$SHA" >/dev/null
cd "$WORKDIR/tree"

echo "==> Installing and building (production profile)"
pnpm install --frozen-lockfile --prefer-offline --ignore-scripts >/dev/null
env -u VITE_TAHTI_API_URL -u VITE_FORCE_MOCK -u VITE_ALLOW_MOCK_FALLBACK -u VITE_ENABLE_DIAGNOSTICS \
  TAHTI_WEB_DEPLOY_PROFILE=prod \
  VITE_DEPLOY_VERSION="rehearsal-$SHA" \
  pnpm --filter @tahti-player/tahti-web build >/dev/null

DIST="packages/tahti-web/dist"
[[ -f "$DIST/index.html" ]] || {
  echo "FAIL: build did not produce $DIST/index.html" >&2
  exit 1
}
if [[ -e "$DIST/map" ]]; then
  echo "FAIL: production build contains the diagnostics atlas" >&2
  exit 1
fi

echo "OK: $SHA builds with the production profile in $((SECONDS - START))s, bundle $(du -sh "$DIST" | cut -f1)."
echo "Note the date and time in docs/todo/HISTORY.md."
