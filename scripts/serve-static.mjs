import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const OUT_DIR = path.resolve(process.cwd(), "out");
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ico": "image/x-icon",
};

function isContained(candidate) {
  const resolved = path.resolve(candidate);
  return resolved === OUT_DIR || resolved.startsWith(OUT_DIR + path.sep);
}

export function resolveStaticFile(urlPath) {
  let clean;
  try {
    clean = decodeURIComponent(String(urlPath || "/").split("?")[0].split("#")[0]);
  } catch {
    return null;
  }
  if (!clean.startsWith("/") || clean.includes("\0")) return null;
  if (clean === "/") {
    const rootIndex = path.join(OUT_DIR, "index.html");
    return fs.existsSync(rootIndex) ? rootIndex : null;
  }

  const base = path.resolve(OUT_DIR, "." + clean);
  if (!isContained(base)) return null;

  if (fs.existsSync(base) && fs.statSync(base).isFile()) return base;

  const htmlCandidate = base + ".html";
  if (isContained(htmlCandidate) && fs.existsSync(htmlCandidate) && fs.statSync(htmlCandidate).isFile()) {
    return htmlCandidate;
  }

  const idxCandidate = path.join(base, "index.html");
  if (isContained(idxCandidate) && fs.existsSync(idxCandidate) && fs.statSync(idxCandidate).isFile()) {
    return idxCandidate;
  }

  return null;
}

const server = http.createServer((req, res) => {
  const file = resolveStaticFile(req.url || "/");
  if (file) {
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
    return;
  }
  const notFound = path.join(OUT_DIR, "404.html");
  res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
  if (fs.existsSync(notFound)) {
    fs.createReadStream(notFound).pipe(res);
  } else {
    res.end("Not found");
  }
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  server.listen(PORT, "127.0.0.1", () => {
    console.log(`Static clean-URL preview serving out/ at http://127.0.0.1:${PORT}`);
  });
}
