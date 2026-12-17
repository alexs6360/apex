/* Preview/branch-deploy noindex guard, PLUS the site's versioned-asset
   caching headers. Two independent concerns living in one function —
   not by preference, but because Netlify's own docs rule it out any
   other way: "If you are... dealing with a URL handled by... an edge
   function... custom headers won't be applied to that content. In
   those cases, the... function should return any required headers
   instead." Both edge functions declared in netlify.toml (this one and
   coming-soon-gate.js) are matched to path "/*", so EVERY request on
   this site — including /styles.css and /script.js — is "handled by"
   an edge function. That makes the site's _headers file permanently
   inert for as long as those two catch-all declarations exist: see
   _headers itself for the full story and confirmed live evidence. The
   fix is exactly what the docs say — this function returns the
   Cache-Control header directly, since _headers structurally cannot.

   1. NOINDEX (unchanged from before): X-Robots-Tag over a
      <meta name="robots"> tag because it needs to apply to the whole
      site (video, images, CSS/JS included — Google documents
      X-Robots-Tag for exactly this). Only ever added on non-production
      deploy contexts — coming-soon-gate.js's own production/preview
      split is untouched, and this stays the mirror image of it.

   2. ASSET CACHING (new): long-lived, immutable Cache-Control, but
      ONLY for /styles.css and /script.js, and ONLY when the request's
      own "v" query parameter is present and matches the exact 8-hex-char
      shape tools/netlify-build.sh's ASSET_VER always produces, and
      ONLY on a 200 response. That three-part guard is deliberate, not
      decorative:
        - path check: no other asset on this site gets long-lived
          caching — see _headers' own comment for the full audit of
          which assets are safe (content-hash-versioned) versus not
          (manually-versioned or entirely unversioned).
        - "v" param shape check: a request for the bare, unversioned
          /styles.css (no query string, or a malformed one) still gets
          whatever this function's caller already set — never promoted
          to immutable. Only the exact versioned URL this project's own
          build generates qualifies, which is the one guarantee that
          makes long-lived caching safe at all (see _headers).
        - status === 200 check: a redirect or error response for either
          path is never cached as if it were the real, versioned asset.
      This runs on EVERY context (production included) — unlike the
      noindex guard above, caching isn't a preview-only concern.

   Applies BOTH independently, in one single header-reconstruction, so
   a request that qualifies for neither (the common case — any HTML
   page, any other static asset) is returned completely unmodified,
   not needlessly re-wrapped.

   This function never opts into Netlify's own edge-function response
   caching (the "config.cache" declaration edge functions support) —
   it still runs fresh on every request, same as before. The caching
   this adds is purely the Cache-Control header value that the
   requester's own browser (and any downstream proxy) sees and obeys;
   Netlify's CDN still invalidates its own cache on every new deploy
   regardless, exactly as before.

   context.deploy.context is read fresh per request at the edge, same
   as coming-soon-gate.js's own check and for the same reason: no
   build-time artifact for Netlify's "already uploaded by a previous
   deploy" dedup to ever reuse across a production/preview boundary. */

const LONG_CACHE_PATHS = new Set(["/styles.css", "/script.js"]);
const ASSET_VER_RE = /^[0-9a-f]{8}$/;

export default async (request, context) => {
  const response = await context.next();
  const url = new URL(request.url);

  const wantsNoindex = context.deploy.context !== "production";

  const assetVer = url.searchParams.get("v");
  const wantsLongCache =
    response.status === 200 &&
    LONG_CACHE_PATHS.has(url.pathname) &&
    assetVer !== null &&
    ASSET_VER_RE.test(assetVer);

  if (!wantsNoindex && !wantsLongCache) return response;

  const headers = new Headers(response.headers);
  if (wantsNoindex) headers.set("X-Robots-Tag", "noindex, nofollow");
  if (wantsLongCache) {
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
