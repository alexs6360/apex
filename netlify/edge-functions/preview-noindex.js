/* Preview/branch-deploy noindex guard — the mirror image of
   coming-soon-gate.js's own context.deploy.context check, for the
   opposite case: coming-soon-gate only ever acts on production
   (preview/branch deploys are explicitly untouched by it, by design,
   so the real site can be reviewed before it ships), which means the
   full, real Homepage on preview--apexexteriorsmidsouth.netlify.app
   (and any other branch deploy) has always served with zero indexing
   protection — fully crawlable, no noindex anywhere. This function
   closes that gap without touching the gate's own logic, routing, or
   production behavior at all: it only ever adds a response header,
   and only on non-production deploys.

   X-Robots-Tag over a <meta name="robots"> tag because this needs to
   apply to the whole site (video, images, CSS/JS included — Google
   explicitly documents X-Robots-Tag for exactly this, non-HTML
   resources a meta tag can't reach), and because reading the response
   unchanged via context.next() first and only ever adding a header
   is less invasive than rewriting the HTML body to inject a tag.

   context.deploy.context is read fresh per request at the edge, same
   as coming-soon-gate.js's own check and for the same reason: no
   build-time artifact for Netlify's "already uploaded by a previous
   deploy" dedup to ever reuse across a production/preview boundary. */
export default async (request, context) => {
  const response = await context.next();
  if (context.deploy.context === "production") return response;

  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
