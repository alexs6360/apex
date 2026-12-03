/* Production-only "coming soon" gate — lives at the edge instead of in
   tools/netlify-build.sh's build-time _redirects. A build-time gate
   bakes its decision into the published files once, at build time; if
   two deploys of the identical commit SHA exist in different contexts
   (e.g. preview already built this commit as a branch-deploy before
   main did), Netlify's "files already uploaded by a previous deploy"
   optimization can reuse one deploy's output for the other, gate and
   all — no error, nothing wrong-looking in the build log. That's
   exactly what took the gate down on 2026-12-03 (see CLAUDE.md). An
   Edge Function has no such failure mode: context.deploy.context is
   read fresh, per request, at the edge, on every single hit — there is
   no build-time artifact for Netlify to dedup across deploys.

   Scope: ONLY context.deploy.context === "production". Preview and
   branch deploys are untouched (not even evaluated past that check) —
   the whole point of those is to review the real site before it
   ships, so they must never show the gate.

   What's NOT gated, and why: coming-soon.html's only external
   resources are Google Fonts (fonts.googleapis.com /
   fonts.gstatic.com) — different origins entirely, never touched by
   this same-origin function regardless. Its own logo mark is inlined
   as SVG in the page itself, not a separate asset request. The one
   same-origin special case is /coming-soon.html itself: left to pass
   through rather than rewritten to itself, which would be a harmless
   no-op but is clearer to skip outright.

   OFF SWITCH: set GATE_ENABLED to false below, then commit and push a
   new commit to main (merge via --no-ff per the CLAUDE.md rule, or a
   direct hotfix commit in an emergency — either way it must be a
   commit main hasn't built before, so Netlify has nothing cached to
   reuse). There is no live, redeploy-free toggle: Netlify's own docs
   are explicit that edge function environment variables are
   snapshotted at deploy time too ("Changes to environment variables
   for edge functions require a build and deploy to take effect") —
   so a dashboard env var would need exactly the same redeploy this
   constant does, while adding a second place (dashboard AND code) to
   remember instead of one. Full procedure is documented in
   CLAUDE.md. */
const GATE_ENABLED = true;

export default async (request, context) => {
  if (!GATE_ENABLED) return context.next();
  if (context.deploy.context !== "production") return context.next();

  const url = new URL(request.url);
  if (url.pathname === "/coming-soon.html") return context.next();

  return new URL("/coming-soon.html", request.url);
};
