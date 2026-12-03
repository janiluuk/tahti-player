# Nuclear upstream sync policy

Tahti Player is a fork of [Nuclear](https://github.com/nukeop/nuclear) (`upstream` remote, `master` branch). The fork's merge base with upstream is 2026-08-11 (`0e064887f`). Since then the tree has been rebranded and `packages/tahti-web` (the only web client), `tahti-ops`, the Tahti Storybook surfaces and most of `@tahti-player/ui` growth have no upstream equivalent.

## Policy

1. **No routine rebase or merge of `upstream/master`.** `TAHTI.md` once suggested `git rebase upstream/master`; with this much divergence that would rewrite shared history and conflict in nearly every package. Do not do it.
2. **Take upstream changes by cherry-pick, one reason each.** Worth taking: a security fix, a Tauri/Rust bug fix, a `@tahti-player/ui` component bug fix that still applies, a plugin SDK fix. Not worth taking: upstream feature work, restyles, anything in a surface Tahti replaced.
3. **Check on a schedule, not on a whim.** Once a month, or before a desktop release:

   ```bash
   git fetch upstream
   git log --oneline --no-merges "$(git merge-base HEAD upstream/master)"..upstream/master \
     -- packages/ui packages/themes packages/plugin-sdk packages/model packages/player/src-tauri
   ```

   Open a `docs/todo/` row only for commits worth taking. Do not keep a running list of everything upstream did.
4. **How to take one:** branch from `origin/master`, `git cherry-pick -x <sha>`, fix conflicts toward Tahti behaviour, run the package tests and the Storybook plays for touched components, and say `upstream <sha>` in the PR title. `-x` records the source hash.
5. **`@tahti-player/ui` is Tahti's now.** Component APIs follow Tahti Storybook. If an upstream component change conflicts with a Tahti story or a `tahti-web` use, Tahti wins and the cherry-pick is dropped.
6. **Themes:** the catalog is `../tahti-registry`, not upstream's registries. Upstream's built-in theme CSS variables are only taken if a Tahti theme needs the same new variable; add it to the Tahti theme directly.
7. **Never open Nuclear PRs from this tree.** If a fix is worth sending upstream, cherry-pick it onto a clean branch in the pristine `~/workspace/nuclear` clone (`TAHTI.md`).
8. **Attribution:** keep the upstream licence and copyright notices; cherry-picks with `-x` keep authorship.

## What this replaces

- The "Sync upstream later" snippet in `TAHTI.md` (now points here).
- The P2 policy row in [`docs/todo/final-season-hardening.md`](todo/final-season-hardening.md).
