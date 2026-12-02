#!/usr/bin/env node
/* Local-only static server for previewing the site without the Netlify
   build step. Run: node tools/dev-server.mjs [port]  (default 8731)

   Exists to close a real bug, not for convenience: index.html (and every
   other page) links its stylesheet as /styles.css?v=__ASSET_VER__.
   __ASSET_VER__ is a literal placeholder — only tools/netlify-build.sh
   substitutes it, with a hash of styles.css+script.js, so the URL
   changes whenever either file does and Netlify's CDN/the browser knows
   to fetch a fresh copy. A bare static server (python -m http.server,
   what this replaces) never substitutes it, so every page always
   requests the exact same literal URL — the browser caches that URL
   once and keeps reusing the cached response, silently, even after
   styles.css changes on disk. There is no visible error; the page just
   renders old CSS. This cost real time across multiple sessions before
   being traced to its actual cause — not a one-off annoyance.

   Two independent fixes, both applied to every response:
   1. Cache-Control: no-store on everything this server sends — the
      browser is never allowed to reuse a cached response for any
      resource, regardless of URL, so this class of bug can't recur
      here even if some other file grows its own versioned-URL
      placeholder later.
   2. __ASSET_VER__ in any .html response is substituted with a fresh
      hash of the CURRENT styles.css + script.js on every single
      request — not once at server start. A value fixed at startup
      would still go stale the moment either file is edited without
      restarting the server, which is the exact failure mode this
      exists to prevent. Computed the same way tools/netlify-build.sh
      does (sha256 of both files concatenated, first 8 hex chars), so
      local runs and real builds produce the same kind of value, just
      recomputed per request instead of once per deploy.

   __PHONE_TEL__ / __PHONE_DISPLAY__ are left as literal placeholders —
   unrelated to the caching bug this fixes, and substituting them isn't
   needed to see real layout/CSS locally. */
import http from "node:http";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.argv[2] || process.env.PORT || 8731);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
};

async function computeAssetVer() {
  const [css, js] = await Promise.all([
    readFile(path.join(ROOT, "styles.css")),
    readFile(path.join(ROOT, "script.js")),
  ]);
  return createHash("sha256").update(css).update(js).digest("hex").slice(0, 8);
}

const server = http.createServer(async (req, res) => {
  try {
    const reqPath = decodeURIComponent(req.url.split("?")[0]);
    const relPath = reqPath.endsWith("/") ? reqPath + "index.html" : reqPath;
    const filePath = path.normalize(path.join(ROOT, relPath));
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    let body;
    try {
      body = await readFile(filePath);
    } catch {
      res.writeHead(404, { "Cache-Control": "no-store" });
      res.end("Not found: " + relPath);
      return;
    }

    const ext = path.extname(filePath);
    const contentType = MIME[ext] || "application/octet-stream";
    const headers = { "Content-Type": contentType, "Cache-Control": "no-store" };

    if (ext === ".html") {
      const assetVer = await computeAssetVer();
      const text = body.toString("utf8").replaceAll("__ASSET_VER__", assetVer);
      res.writeHead(200, headers);
      res.end(text);
    } else {
      res.writeHead(200, headers);
      res.end(body);
    }
  } catch (err) {
    res.writeHead(500, { "Cache-Control": "no-store" });
    res.end("Server error: " + (err && err.message));
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`dev server: http://127.0.0.1:${PORT}/`);
  console.log(`Cache-Control: no-store on every response; __ASSET_VER__ recomputed per request from the current styles.css + script.js.`);
});
