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

## Design direction: premium, not a generic contractor template

Apex Exteriors is a premium, modern exterior construction brand, not a
generic roofing contractor site. Use https://www.eagleview.com/ as the
quality benchmark for visual hierarchy, spacing, professional polish,
and interaction design — aim for the sophistication of a high-end
architectural or technology company, while keeping Apex's own branding
(black/#FF8200/#4B5563/#FFFFFF) and real jobsite photography. Do not
copy EagleView's branding, layout, or content — it's a bar for quality,
not a template to clone.

Prioritize: a deliberate balance of light and dark sections (not a run
of several dark sections in a row — see the page-rhythm comments
throughout styles.css); strong typographic hierarchy and generous
white space; large cinematic imagery and elegant project presentation;
clean grids, refined navigation, and consistent spacing; smooth,
purposeful animation and microinteractions (not decoration for its own
sake); excellent desktop and mobile responsiveness.

Avoid: repetitive black sections back-to-back, excessive decorative
grid-pattern backgrounds, generic card layouts, stock photography, and
anything that reads as an AI-generated template rather than a real,
specific site.

Why: standing direction from the homeowner (2026-12-08), given after
two Featured Work iterations — the first shipped new functionality
without changing the section's actual visual design, which wasn't
good enough on its own. Visual quality is a first-class requirement
here, not an afterthought once the behavior works; when a design
choice is ambiguous, prefer the option closer to this bar.

## Mandatory standard: no AI aesthetic (permanent, every page)

This is a permanent requirement for the entire site, not a one-off note —
apply it to every future page and every revision of an existing one,
without being asked again.

**Never:**
- AI-generated photography or illustration, anywhere, for any purpose.
- Artificial photographic enhancement or fabricated imagery (no sky
  replacement, no invented details, no "enhance" filters that change
  what a photo actually shows).
- The generic AI-website look: oversized rounded floating cards with
  drop shadows stacked for their own sake, decorative glowing orbs/blobs,
  gradient meshes with no content reason to be there, a second or third
  invented blur recipe, stock-photo-with-generic-diverse-people hero
  imagery, or a layout that could belong to any SaaS landing page
  template rather than this specific company.
- Animation or motion added because a page "feels static," rather than
  because it clarifies hierarchy, guides attention, or confirms an
  action. Decoration is not a reason to animate.
- A fourth, fifth, or sixth micro-pattern invented where an established
  one (the shared blur recipe, the 2px/4px radius tokens, the `.apex-grid`
  system, the `.reveal`/`.rv-*` motion system) already does the job.

**Always:**
- Real Apex/Memphis photography, intentional typography (Inter, the
  established weight/size scale — see DESIGN-SYSTEM.md), the actual
  48px architectural grid, generous and purposeful negative space, and
  a visual hierarchy a human art director would sign off on.
- Motion that is restrained, coordinated as one sequence rather than
  several independent effects firing at once, and that respects
  `prefers-reduced-motion` (the sitewide base rule in `styles.css`
  already forces near-zero animation/transition duration under that
  query — new motion work should rely on that rather than reinvent it).
- A bar of "would a high-end professional digital design agency ship
  this," not "does this technically work." EagleView
  (https://www.eagleview.com/) and the architectural-studio reference
  noted below are the quality benchmarks — never templates to clone,
  never a source for someone else's branding, photography, or copy.

Modern does not mean adding more effects. It means better composition,
craftsmanship, and restraint. When a choice is ambiguous between "more
polished and restrained" and "more decorated," take the restrained one.

Why: explicit standing instruction from the homeowner (2026-12-31),
elevating and generalizing what the "avoid: ...anything that reads as
an AI-generated template" line below had already been gesturing at for
every page built since — made its own permanent, explicit section so it
is never treated as scoped to whichever page prompted it.

## Second design benchmark: high-end architectural studio sites

A second reference (`APEX_Modern_Architectural_Design_Reference.webp`,
a dribbble.com architecture-studio hero — oversized elegant display
type, immersive photography, layered glass panels, confident
composition/depth/spacing) is a benchmark alongside EagleView, same
rule: quality bar, never a template to clone, never Apex's own
branding/photography/copy replaced by someone else's.

Glassmorphism specifically is NOT on the general "avoid" list above
when it's purposeful: a blurred/translucent panel over real photography
or video, reused from an already-approved pattern (the site's own fixed
nav header already does exactly this — `backdrop-filter: blur(14px)
saturate(140%)` over a translucent gradient, ported from this same
reference earlier — and Featured Work's chooser bar now reuses that
identical treatment rather than inventing a second one). What's still
avoided is decorative glass/glow with no content reason to be there, or
a different blur recipe per section instead of reusing the one already
established.

**Elevate execution, don't replace finalized work.** When asked to
apply a visual reference to an already-approved section, the default is
refinement (typography, polish, a tasteful glass touch on something
already translucent) — not a structural rebuild of layout, photography,
or an already-approved entrance animation — unless the homeowner
explicitly asks for a rebuild of that specific section. The homepage
hero (video, copy, entrance animation, layout) is explicitly preserved
under this rule as of 2026-12-12 and should not be restructured without
a direct instruction to do so.

Real, verified founder credentials exist beyond what the homepage
founder bio currently states — 10 years in law enforcement (already in
the bio), 6 years of roofing industry experience, and National Director
of Sales experience at a large multi-branch roofing company (both not
yet written anywhere on the site). These are earmarked for a future
Why Us page/section, not homepage stat cards — do not fabricate numeric
business stats (years in business, completed-project counts, etc.) for
the homepage or anywhere else; use only real figures the homeowner
provides, and only where asked for.

## Sitewide typography: Inter, not Space Grotesk/Switzer

Both type tokens (`--font-display`, `--font-body`) are `"Inter"`, loaded
as a variable font (`Inter:wght@300..900`) in every real page's `<head>`
(not `coming-soon.html`, which intentionally keeps its own separate
Montserrat branding as a temporary gate page, not part of the main
site's design system). Replaces the old Space Grotesk (display) +
Switzer/Fontshare (body) split, changed 2026-12-12 per explicit
instruction. Every font-weight value already used across the site
(350/400/500/600/650/700/750, not just round hundreds) renders as its
own real weight because Inter loads as a true variable font — the old
fixed Space Grotesk 500/700 request faked anything in between from the
nearest loaded cut.

## The architectural grid: one shared class, not a per-section pattern

A 48px × 48px line grid (inspired by architectural plans/precision
construction) is a permanent part of Apex's visual identity, not a
one-off hero effect. `.hero__grid` is the original, already-tuned
reference implementation — left exactly as it is, never refactored
onto the shared version below, since it already shipped and there's no
reason to touch a working section just to make it share code.

Every other section reaches for the shared utility instead of writing
a new grid declaration: `.apex-grid` (base — 48px cell, defaults to 6%
white lines for dark sections), `.apex-grid--on-light` (swaps to 5%
near-black — the upper end of a 3–5% range, not the middle; see the
"why" below), and `.apex-grid--fade-radial` (one reusable radial-fade
mask shape; each section only overrides where it's centered, via
`--grid-fade-pos` in a scoped rule, e.g. `.founder .apex-grid { --grid-fade-pos: 72% 50%; }`).
Markup is always the same shape: `<div class="apex-grid [--on-light]
[--fade-radial]" aria-hidden="true"></div>` as the first child of the
section, before its real content.

Real photography (project photos, the founder photo, the storm radar
panel, the hero video, the Memphis bridge photo) needs no special
cutout handling — it's fully opaque and simply paints over this layer
wherever it sits. Don't add grid lines to sections built around a
single dominant photograph with no real surrounding shell (Service
Area); the grid is for the shell of a section, not for layering on
top of or fighting with photography that's already the point.

**Any section that adds `.apex-grid` must also set `isolation: isolate`
on that section's own rule.** This is not optional decoration — without
it, the grid can render completely invisible (not just faint) rather
than merely subtle.

Why: `.apex-grid`'s background div uses `z-index: -1` (so it paints
behind the section's real content) and relies on its parent section
establishing its own stacking context. `position: relative` alone does
*not* establish one — only an explicit `z-index` (even `0`), `isolation:
isolate`, a transform, a filter, or similar does. `.hero` and
`.storm-check` happened to already have an explicit z-index from
unrelated earlier work, which accidentally made their grids work;
`.featured-work`, `.founder`, and `.contact` had no such accident, and
their grids rendered completely invisible — not merely subtle, literally
not painting at all — until `isolation: isolate` was added explicitly.
Confirmed live (a solid red test background on the grid div was
invisible at z-index:-1 and fully opaque at z-index:10) before
settling on `isolation: isolate` as the fix, rather than assumed from
reading the CSS alone. Added 2026-12-12.

## Save screenshots where the user can get to them

Browser-automation screenshots (the `computer`/`zoom` tools' `save_to_disk`
output) land in a Chrome-extension temp directory under `/var/folders/...`
by default — not reliably reachable from outside this session. Instead,
save to `.screenshots/` in the repo root (gitignored — these are review
artifacts, not project files) and always give the full absolute path,
not a bare filename.

Why: a bare filename or a `/var/folders/...` path looks like a normal
result but isn't somewhere the user can actually open it.
