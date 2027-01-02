import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseCliArgs } from "./hosting-lib.mjs";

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

function isContained(candidate, rootDir) {
  const rel = path.relative(rootDir, candidate);
  if (!rel) return true;
  if (rel.startsWith("..") || path.isAbsolute(rel)) return false;
  return true;
}

function isRealContainedFile(candidate, realRoot) {
  try {
    const st = fs.lstatSync(candidate);
    if (st.isSymbolicLink() || !st.isFile()) return null;
    const real = fs.realpathSync(candidate);
    if (!isContained(real, realRoot)) return null;
    return real;
  } catch {
    return null;
  }
}

export function resolveStaticFile(urlPath, outDir = path.resolve(process.cwd(), "out")) {
  let realRoot;
  try {
    const rootStat = fs.lstatSync(outDir);
    if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) return null;
    realRoot = fs.realpathSync(outDir);
  } catch {
    return null;
  }

  let clean;
  try {
    clean = decodeURIComponent(String(urlPath || "/").split("?")[0].split("#")[0]);
  } catch {
    return null;
  }
  if (!clean.startsWith("/") || clean.includes("\0") || clean.includes("\\")) return null;

  if (clean === "/") {
    return isRealContainedFile(path.join(realRoot, "index.html"), realRoot);
  }

  // Never allow path traversal segments even before path.resolve
  const rawSegments = clean.split("/");
  if (rawSegments.some((seg) => seg === ".." || seg === ".")) return null;

  const base = path.resolve(realRoot, "." + clean);
  if (!isContained(base, realRoot)) return null;

  const literal = isRealContainedFile(base, realRoot);
  if (literal) return literal;

  const htmlCandidate = isRealContainedFile(`${base}.html`, realRoot);
  if (htmlCandidate) return htmlCandidate;

  const idxCandidate = isRealContainedFile(path.join(base, "index.html"), realRoot);
  if (idxCandidate) return idxCandidate;

  return null;
}

export function createStaticServer({ outDir = path.resolve(process.cwd(), "out") } = {}) {
  const realRoot = fs.realpathSync(path.resolve(outDir));
  const server = http.createServer((req, res) => {
    const file = resolveStaticFile(req.url || "/", realRoot);
    if (file) {
      const ext = path.extname(file).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(file).pipe(res);
      return;
    }
    const notFound = isRealContainedFile(path.join(realRoot, "404.html"), realRoot);
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    if (notFound) {
      fs.createReadStream(notFound).pipe(res);
    } else {
      res.end("Not found");
    }
  });
  return { server, realRoot };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = parseCliArgs(process.argv.slice(2));
  const outDir = path.resolve(
    typeof args.out === "string"
      ? args.out
      : process.env.OUT_DIR || path.join(process.cwd(), "out"),
  );
  const port = Number(typeof args.port === "string" ? args.port : process.env.PORT || 4173);
  const host = typeof args.host === "string" ? args.host : "127.0.0.1";
  if (!["127.0.0.1", "localhost", "::1"].includes(host)) {
    console.error(`Refusing non-loopback host: ${host}`);
    process.exit(1);
  }

  const { server, realRoot } = createStaticServer({ outDir });
  server.listen(port, host, () => {
    const addr = server.address();
    const actualPort = typeof addr === "object" && addr ? addr.port : port;
    const hostDisplay = host === "::1" ? "[::1]" : host;
    console.log(
      JSON.stringify({
        event: "listening",
        url: `http://${hostDisplay}:${actualPort}`,
        servedRoot: realRoot,
      }),
    );
  });
}
