// Local preview: static files + /api/* functions, like Vercel. `node scripts/dev.mjs [port]`
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.argv[2]) || 8780;
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json", ".svg": "image/svg+xml" };

http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path.startsWith("/api/")) {
    let raw = ""; for await (const c of req) raw += c;
    try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = raw; }
    try {
      const mod = await import(pathToFileURL(join(root, path.replace(/\/$/, "") + ".js")).href);
      return await mod.default(req, res);
    } catch (e) { res.statusCode = 500; return res.end(String(e.stack || e)); }
  }
  let file = normalize(join(root, path));
  if (!file.startsWith(root)) { res.statusCode = 403; return res.end(); }
  try { if ((await stat(file)).isDirectory()) file = join(file, "index.html"); } catch {}
  try { const data = await readFile(file); res.setHeader("Content-Type", types[extname(file)] || "application/octet-stream"); res.end(data); }
  catch { res.statusCode = 404; res.end("not found"); }
}).listen(port, () => console.log("http://localhost:" + port));
