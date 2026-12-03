# Standing rules

## Ship finished work, don't hold it

When work is finished and verified, commit and push to `preview` as part
of finishing — not as a separate step waiting on a prompt. Then report
the commit SHA and the deploy state read from the Netlify API (not
assumed from the push alone). If something should NOT be pushed, say so
explicitly rather than leaving it uncommitted by default.

Why: finished work sitting uncommitted in the working tree means the
next review is against a stale build, not what was actually done. This
happened twice in two days before the rule was written.

## Never fast-forward preview into main — always --no-ff

When merging `preview` into `main`, always use `git merge --no-ff`, so
`main` gets its own distinct commit SHA that `preview` (or any branch
deploy) has never built before. Never `git merge --ff-only` for this
merge direction, even though it's been this project's pattern so far.

Why: Netlify's deploy pipeline will reuse already-uploaded files from
an earlier deploy of the *same commit SHA*, regardless of deploy
context. This repo's build (tools/netlify-build.sh) is deliberately
context-dependent — the coming-soon gate's redirect only gets appended
when `$CONTEXT=production` — so the same commit legitimately produces
different output on `preview` (branch-deploy, no gate) than on `main`
(production, gate). A fast-forward merge ships that exact commit SHA
to `main` unchanged, and Netlify's dedup can reuse the ungated
`preview` build's output for the "production" deploy instead of
running a fresh one — no error, no warning, gate silently absent. This
is what took the site down on 2026-12-03: `86e9750` was fast-forwarded
from `preview` to `main`, and `main`'s "production" deploy served the
`preview` branch-deploy's cached, ungated files. `--no-ff` gives `main`
its own merge-commit SHA that no other branch has ever built, which
defeats the dedup at the root — Netlify has nothing to reuse.

## Turning the coming-soon gate off

The gate is `netlify/edge-functions/coming-soon-gate.js`, declared in
`netlify.toml`. It only ever affects `context.deploy.context ===
"production"` — preview and branch deploys are never touched.

To turn it off: open that file, set `GATE_ENABLED` (top of the file)
to `false`, then commit and push a new commit to `main` — `--no-ff` if
it's coming from `preview` (see the rule above), a direct commit on
`main` if it's an emergency and going through preview first isn't
worth the delay. Either way it must be a commit `main` hasn't built
before.

This is NOT instant and NOT a dashboard toggle. An environment
variable would feel more like a quick flip, but Netlify's own docs are
explicit that edge function env vars are snapshotted at deploy time
too — changing one still requires a fresh build and deploy to take
effect, same as this constant. A code constant costs the same redeploy
and leaves one place to look instead of two, which is why this isn't
wired through an env var at all. There is no way to drop the gate in
under the time a deploy takes, full stop.

## Save screenshots where the user can get to them

Browser-automation screenshots (the `computer`/`zoom` tools' `save_to_disk`
output) land in a Chrome-extension temp directory under `/var/folders/...`
by default — not reliably reachable from outside this session. Instead,
save to `.screenshots/` in the repo root (gitignored — these are review
artifacts, not project files) and always give the full absolute path,
not a bare filename.

Why: a bare filename or a `/var/folders/...` path looks like a normal
result but isn't somewhere the user can actually open it.
