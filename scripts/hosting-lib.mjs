import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const CANONICAL_ORIGIN = "https://abdulganiyyu-dev.web.app";
export const EXPECTED_PROJECT = "abdulganiyyu-dev";
export const EXPECTED_SITE = "abdulganiyyu-dev";
export const VERIFICATION_FILES = [
  "BingSiteAuth.xml",
  "google946b50a9381c0964.html",
  "googlec4f8a539da09158f.html",
];
export const FLAT_SEGMENT_NAMES = new Set([
  "__next.__PAGE__.txt",
  "__next._tree.txt",
  "__next._index.txt",
  "__next._full.txt",
  "__next._head.txt",
]);

export function toPosix(p) {
  return p.split(path.sep).join("/").replace(/\\/g, "/");
}

export function sha256Buffer(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

export function sha256File(filePath) {
  const h = crypto.createHash("sha256");
  const fd = fs.openSync(filePath, "r");
  const buf = Buffer.allocUnsafe(64 * 1024);
  try {
    let n;
    while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      h.update(buf.subarray(0, n));
    }
  } finally {
    fs.closeSync(fd);
  }
  return h.digest("hex");
}

export function computePackagerDigest(pairs) {
  const sorted = [...pairs].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return sha256Buffer(Buffer.from(JSON.stringify(sorted), "utf8"));
}

export function isValidSha256Hex(value) {
  return typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
}

export function isLoopbackOrigin(urlStr) {
  let u;
  try {
    u = new URL(urlStr);
  } catch {
    return false;
  }
  return (
    u.protocol === "http:" &&
    ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname) &&
    !u.username &&
    !u.password &&
    u.pathname === "/" &&
    !u.search &&
    !u.hash
  );
}

export function normalizeForComparison(absPath) {
  const resolved = path.resolve(absPath);
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

export function isSameOrInside(candidate, base) {
  const c = normalizeForComparison(candidate);
  const b = normalizeForComparison(base);
  if (c === b) return true;
  const rel = path.relative(b, c);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

function resolveNearestExistingRealpath(targetPath) {
  const resolved = path.resolve(targetPath);
  let cur = resolved;
  const tail = [];
  while (!fs.existsSync(cur)) {
    const parent = path.dirname(cur);
    if (parent === cur) break;
    tail.unshift(path.basename(cur));
    cur = parent;
  }
  const realBase = fs.existsSync(cur) ? fs.realpathSync(cur) : cur;
  return path.join(realBase, ...tail);
}

export function assertSafeRelativePosixPath(rel) {
  if (typeof rel !== "string" || !rel.length) {
    throw new Error(`Invalid empty path`);
  }
  if (rel.includes("\\") || rel.includes("\0") || rel.startsWith("/") || /^[a-zA-Z]:/.test(rel)) {
    throw new Error(`Unsafe relative path: ${rel}`);
  }
  const parts = rel.split("/");
  for (const part of parts) {
    if (!part || part === "." || part === "..") {
      throw new Error(`Invalid path segment in: ${rel}`);
    }
  }
}

export function assertSafeDestination(inputDir, destRoot) {
  const rawResolved = path.resolve(inputDir);
  if (!fs.existsSync(rawResolved)) {
    throw new Error(`Input directory does not exist: ${rawResolved}`);
  }
  const rawStat = fs.lstatSync(rawResolved);
  if (rawStat.isSymbolicLink() || !rawStat.isDirectory()) {
    throw new Error(`Input path must be a real directory (not a symlink/junction): ${rawResolved}`);
  }
  const realInput = fs.realpathSync(rawResolved);

  const destResolved = path.resolve(destRoot);
  if (destResolved === path.parse(destResolved).root) {
    throw new Error(`Refusing filesystem root as destination: ${destResolved}`);
  }
  if (fs.existsSync(destResolved)) {
    throw new Error(`Destination already exists (refusing overwrite): ${destResolved}`);
  }
  const realDest = resolveNearestExistingRealpath(destResolved);

  // Reject identical, nested, or overlapping trees in either direction
  if (isSameOrInside(realDest, realInput) || isSameOrInside(realInput, realDest)) {
    throw new Error(`Destination overlaps input directory: input=${realInput} dest=${realDest}`);
  }
  // Reject putting destination inside input's parent if basename matches 'out'
  return { realInput, destResolved, realDest };
}

export function detectCaseCollisions(posixPaths) {
  const seen = new Map();
  const collisions = [];
  for (const p of posixPaths) {
    const folded = p.normalize("NFC").toLowerCase();
    if (seen.has(folded) && seen.get(folded) !== p) {
      collisions.push([seen.get(folded), p]);
    } else {
      seen.set(folded, p);
    }
  }
  return collisions;
}

export function scanDirectory(rootDir) {
  const rootResolved = path.resolve(rootDir);
  const rootStat = fs.lstatSync(rootResolved);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new Error(`Path must be a real directory (not symlink/junction): ${rootResolved}`);
  }
  const realRoot = fs.realpathSync(rootResolved);
  const files = new Map();
  const dirs = new Set();
  const seenFolded = new Map();
  const caseCollisions = [];
  let totalBytes = 0;

  function walk(prefix) {
    const dirAbs = prefix ? path.join(realRoot, prefix) : realRoot;
    const names = fs.readdirSync(dirAbs).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    for (const name of names) {
      if (name.includes("\\") || name.includes("\0")) {
        throw new Error(`Unsafe filename character in: ${prefix}${name}`);
      }
      const rel = prefix + name;
      const abs = path.join(realRoot, rel);
      const st = fs.lstatSync(abs);
      if (st.isSymbolicLink()) {
        throw new Error(`Refusing symlink or junction inside tree: ${rel}`);
      }
      const folded = rel.normalize("NFC").toLowerCase();
      if (seenFolded.has(folded) && seenFolded.get(folded) !== rel) {
        caseCollisions.push([seenFolded.get(folded), rel]);
      } else {
        seenFolded.set(folded, rel);
      }
      if (st.isDirectory()) {
        dirs.add(rel);
        walk(rel + "/");
      } else if (st.isFile()) {
        files.set(rel, { size: st.size, sha256: sha256File(abs) });
        totalBytes += st.size;
      } else {
        throw new Error(`Unsupported special filesystem entry: ${rel}`);
      }
    }
  }

  walk("");
  return { realRoot, files, dirs, totalBytes, caseCollisions };
}

export function parseSitemap(xml, expectedOrigin = CANONICAL_ORIGIN) {
  if (typeof xml !== "string" || !xml.trim() || !xml.includes("<urlset")) {
    throw new Error("Invalid sitemap.xml: missing <urlset>");
  }
  const matches = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)];
  if (matches.length === 0) {
    throw new Error("Invalid sitemap.xml: contains 0 <loc> entries");
  }
  const routes = [];
  const seen = new Set();
  for (const m of matches) {
    const raw = m[1].trim();
    let u;
    try {
      u = new URL(raw);
    } catch {
      throw new Error(`Invalid sitemap URL: ${raw}`);
    }
    if (u.origin !== expectedOrigin) {
      throw new Error(`Unexpected sitemap origin (expected ${expectedOrigin}): ${raw}`);
    }
    if (u.search || u.hash) {
      throw new Error(`Sitemap URL must not contain query or hash: ${raw}`);
    }
    const cleanPath = u.pathname === "/" ? "/" : u.pathname.replace(/\/+$/, "");
    if (!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)?)?$/.test(cleanPath)) {
      throw new Error(`Unexpected sitemap route shape: ${raw}`);
    }
    const rel = cleanPath === "/" ? "" : cleanPath.slice(1);
    if (seen.has(rel)) {
      throw new Error(`Duplicate sitemap route: ${raw}`);
    }
    seen.add(rel);
    routes.push(rel);
  }
  if (!seen.has("")) {
    throw new Error("Sitemap must include root route '/'");
  }
  return routes;
}

export function expectedPagePayloadParts(routeRel) {
  if (!routeRel) return ["__next.__PAGE__.txt"];
  const pieces = routeRel.split("/");
  if (pieces.length === 1) {
    return [`__next.${pieces[0]}`, "__PAGE__.txt"];
  }
  if (pieces.length === 2) {
    return [`__next.${pieces[0]}`, "$d$slug", "__PAGE__.txt"];
  }
  throw new Error(`Unsupported route depth for route: ${routeRel}`);
}

export function expectedPageHtmlPath(routeRel, files) {
  if (!routeRel) {
    return files.has("index.html") ? "index.html" : null;
  }
  if (files.has(`${routeRel}.html`)) return `${routeRel}.html`;
  if (files.has(`${routeRel}/index.html`)) return `${routeRel}/index.html`;
  return null;
}

export function planPackagingFromInventory({ files, dirs, sitemapXml, readBytes, expectedOrigin = CANONICAL_ORIGIN }) {
  const routes = parseSitemap(sitemapXml, expectedOrigin);

  // Cross-check every sitemap route has exported HTML
  const missingHtml = [];
  for (const r of routes) {
    if (!expectedPageHtmlPath(r, files)) {
      missingHtml.push(r || "/");
    }
  }
  if (missingHtml.length > 0) {
    throw new Error(`Sitemap routes missing exported HTML: ${missingHtml.join(", ")}`);
  }

  // Cross-check non-indexed 404.html / _not-found
  if (!files.has("404.html")) {
    throw new Error("Missing exported 404.html");
  }

  // Also check exported HTML pages not in sitemap (must exclude verification files and 404/index)
  const expectedRouteSet = new Set(routes);
  const nonIndexedHtmlRoutes = [];
  for (const rel of files.keys()) {
    if (!rel.endsWith(".html")) continue;
    if (rel === "index.html" || rel === "404.html" || rel === "_not-found.html" || rel === "_not-found/index.html") continue;
    if (/^google[0-9a-f]+\.html$/i.test(rel)) continue;
    const asRoute = rel.endsWith("/index.html") ? rel.slice(0, -"/index.html".length) : rel.slice(0, -".html".length);
    if (!expectedRouteSet.has(asRoute)) {
      nonIndexedHtmlRoutes.push(asRoute);
    }
  }

  const allRoutes = [...routes, ...nonIndexedHtmlRoutes, "_not-found"];
  const allowedPages = new Set();
  const allowedNestedDirs = new Set();
  const renameMap = new Map();
  const renames = [];

  for (const route of allRoutes) {
    const prefix = route ? `${route}/` : "";
    const parts = expectedPagePayloadParts(route);
    const flat = prefix + parts.join(".");
    const nested = prefix + parts.join("/");
    const candidates = [...new Set([flat, nested])].filter((k) => files.has(k));

    if (candidates.length === 0) {
      throw new Error(`Missing page payload for route '${route || "/"}' (expected ${flat} or ${nested})`);
    }
    if (candidates.length > 1) {
      throw new Error(`Conflicting flat and nested payloads for route '${route || "/"}': ${candidates.join(" AND ")}`);
    }

    const srcKey = candidates[0];
    const headBytes = readBytes(srcKey);
    if (!headBytes || headBytes.length === 0) {
      throw new Error(`Page payload is empty: ${srcKey}`);
    }
    const preview = headBytes.subarray(0, 160).toString("utf8");
    if (/^\s*<(?:!doctype|html)/i.test(preview)) {
      throw new Error(`Page payload contains HTML instead of RSC data: ${srcKey}`);
    }

    allowedPages.add(srcKey);
    if (srcKey !== flat) {
      const meta = files.get(srcKey);
      renameMap.set(srcKey, flat);
      renames.push({
        from: srcKey,
        to: flat,
        size: meta.size,
        sha256: meta.sha256,
        reason: parts.includes("$d$slug")
          ? "Flatten nested dynamic segment RSC payload to dotted filename"
          : "Flatten nested static segment RSC payload to dotted filename",
      });
      for (let i = 1; i < parts.length; i++) {
        allowedNestedDirs.add(prefix + parts.slice(0, i).join("/"));
      }
    }
  }

  // Reject unknown/ambiguous nested __next.* directories
  const nestedDirPattern = /(^|\/)__next\.[^/]+(?:\/|$)/;
  for (const d of dirs) {
    if (nestedDirPattern.test(d) && !allowedNestedDirs.has(d)) {
      throw new Error(`Unknown or unexpected nested __next.* segment directory: ${d}`);
    }
  }

  // Reject unrecognized __next.* / __PAGE__.txt files inside nested segment folders
  for (const f of files.keys()) {
    const base = path.posix.basename(f);
    if (/(^|\/)__next\.[^/]+\//.test(f) || base === "__PAGE__.txt" || (base.startsWith("__next.") && base.endsWith(".__PAGE__.txt"))) {
      if (!allowedPages.has(f)) {
        throw new Error(`Unrecognized or duplicate RSC page payload: ${f}`);
      }
    }
  }

  // Build exact bijection output map + collision checks
  const outputMap = new Map();
  const outputToSource = new Map();
  const outPaths = [];
  for (const [src, meta] of files) {
    assertSafeRelativePosixPath(src);
    const dst = renameMap.get(src) ?? src;
    assertSafeRelativePosixPath(dst);
    if (outputMap.has(dst)) {
      throw new Error(`Duplicate packaging target '${dst}' from '${outputToSource.get(dst)}' and '${src}'`);
    }
    outputMap.set(dst, { size: meta.size, sha256: meta.sha256, source: src });
    outputToSource.set(dst, src);
    outPaths.push(dst);
  }

  const caseCollisions = detectCaseCollisions(outPaths);
  if (caseCollisions.length > 0) {
    throw new Error(`Case-folded output collision(s): ${JSON.stringify(caseCollisions)}`);
  }

  // File/directory conflicts
  const outDirSet = new Set();
  for (const dst of outPaths) {
    const segs = dst.split("/");
    for (let i = 1; i < segs.length; i++) {
      outDirSet.add(segs.slice(0, i).join("/"));
    }
  }
  for (const dst of outPaths) {
    if (outDirSet.has(dst)) {
      throw new Error(`File/directory conflict in output at: ${dst}`);
    }
  }

  const sourcePairs = [...files.entries()].map(([k, v]) => [k, v.sha256]);
  const outputPairs = [...outputMap.entries()].map(([k, v]) => [k, v.sha256]);

  return {
    routes,
    nonIndexedHtmlRoutes,
    allRoutes,
    renames: renames.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0)),
    outputMap,
    fileCount: outputMap.size,
    totalBytes: [...files.values()].reduce((s, v) => s + v.size, 0),
    sourceDigest: computePackagerDigest(sourcePairs),
    outputDigest: computePackagerDigest(outputPairs),
  };
}

export function validateHostingConfig(firebaseJsonText, firebasercText) {
  let fb;
  try {
    fb = JSON.parse(firebaseJsonText.replace(/^\uFEFF/, ""));
  } catch (e) {
    throw new Error(`Invalid firebase.json: ${e.message}`);
  }
  const h = fb?.hosting;
  if (!h || typeof h !== "object" || Array.isArray(h)) {
    throw new Error("firebase.json missing hosting object");
  }
  if (h.site !== EXPECTED_SITE) {
    throw new Error(`firebase.json hosting.site must be '${EXPECTED_SITE}', got '${h.site}'`);
  }
  if (h.public !== "out") {
    throw new Error(`firebase.json hosting.public must be 'out', got '${h.public}'`);
  }
  if (h.cleanUrls !== true) {
    throw new Error(`firebase.json hosting.cleanUrls must be true`);
  }
  if (h.trailingSlash !== false) {
    throw new Error(`firebase.json hosting.trailingSlash must be false`);
  }
  for (const forbidden of ["target", "source", "predeploy", "postdeploy"]) {
    if (forbidden in h) {
      throw new Error(`firebase.json must not define hosting.${forbidden}`);
    }
  }
  if ((h.rewrites || []).length !== 0) {
    throw new Error("firebase.json must not define hosting.rewrites");
  }
  if ((h.redirects || []).length !== 0) {
    throw new Error("firebase.json must not define hosting.redirects");
  }
  if (Object.keys(fb).some((k) => k !== "hosting")) {
    throw new Error(`firebase.json contains unexpected top-level keys: ${Object.keys(fb).join(", ")}`);
  }

  let rc;
  try {
    rc = JSON.parse(firebasercText.replace(/^\uFEFF/, ""));
  } catch (e) {
    throw new Error(`Invalid .firebaserc: ${e.message}`);
  }
  if (rc?.projects?.default !== EXPECTED_PROJECT) {
    throw new Error(`.firebaserc projects.default must be '${EXPECTED_PROJECT}', got '${rc?.projects?.default}'`);
  }
  return {
    site: h.site,
    public: h.public,
    cleanUrls: h.cleanUrls,
    trailingSlash: h.trailingSlash,
    project: rc.projects.default,
    firebaseJsonSha256: sha256Buffer(Buffer.from(firebaseJsonText, "utf8")),
    firebasercSha256: sha256Buffer(Buffer.from(firebasercText, "utf8")),
  };
}

function hasUtf8Bom(buf) {
  return buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
}

export function checkVerificationFiles({ repoRoot, rawDir, packagedDir, gitRef = "HEAD" }) {
  const results = [];
  const errors = [];
  const hasGit = repoRoot && fs.existsSync(path.join(repoRoot, ".git"));

  for (const name of VERIFICATION_FILES) {
    const entry = { file: name, ok: true };
    const rawPath = path.join(rawDir, name);
    const pkgPath = packagedDir ? path.join(packagedDir, name) : null;
    const pubPath = repoRoot ? path.join(repoRoot, "public", name) : null;

    if (!fs.existsSync(rawPath)) {
      errors.push(`Missing verification file in raw export: ${name}`);
      results.push({ ...entry, ok: false, error: "missing_in_raw" });
      continue;
    }
    const rawBuf = fs.readFileSync(rawPath);
    if (hasUtf8Bom(rawBuf)) {
      errors.push(`Unexpected UTF-8 BOM in raw verification file: ${name}`);
      results.push({ ...entry, ok: false, error: "bom_in_raw" });
      continue;
    }
    entry.rawBytes = rawBuf.length;
    entry.rawSha256 = sha256Buffer(rawBuf);
    entry.rawHasCrlf = rawBuf.includes(Buffer.from("\r\n"));

    if (pubPath && fs.existsSync(pubPath)) {
      const pubBuf = fs.readFileSync(pubPath);
      if (hasUtf8Bom(pubBuf)) {
        errors.push(`Unexpected UTF-8 BOM in public/${name}`);
        results.push({ ...entry, ok: false, error: "bom_in_public" });
        continue;
      }
      entry.publicBytes = pubBuf.length;
      entry.publicSha256 = sha256Buffer(pubBuf);
      entry.publicMatchesRaw = pubBuf.equals(rawBuf);
      if (!entry.publicMatchesRaw) {
        errors.push(`Raw export verification file differs from public/${name} (byte mismatch)`);
        entry.ok = false;
      }
    }

    if (pkgPath) {
      if (!fs.existsSync(pkgPath)) {
        errors.push(`Missing verification file in packaged output: ${name}`);
        results.push({ ...entry, ok: false, error: "missing_in_packaged" });
        continue;
      }
      const pkgBuf = fs.readFileSync(pkgPath);
      if (hasUtf8Bom(pkgBuf)) {
        errors.push(`Unexpected UTF-8 BOM in packaged verification file: ${name}`);
        results.push({ ...entry, ok: false, error: "bom_in_packaged" });
        continue;
      }
      entry.packagedBytes = pkgBuf.length;
      entry.packagedSha256 = sha256Buffer(pkgBuf);
      entry.rawMatchesPackaged = pkgBuf.equals(rawBuf);
      if (!entry.rawMatchesPackaged) {
        errors.push(`Packaged verification file differs from raw export: ${name}`);
        entry.ok = false;
      }
    }

    // Compare against Git blob using binary-safe execFileSync; allow ONLY in-memory CRLF -> LF equivalence
    if (hasGit) {
      try {
        const gitBlob = execFileSync("git", ["--no-optional-locks", "-C", repoRoot, "show", `${gitRef}:public/${name}`], {
          maxBuffer: 4 * 1024 * 1024,
        });
        entry.gitBlobBytes = gitBlob.length;
        entry.gitBlobSha256 = sha256Buffer(gitBlob);
        entry.rawEqualsGitBlob = rawBuf.equals(gitBlob);
        const crlfToLf = Buffer.from(rawBuf.toString("latin1").replace(/\r\n/g, "\n"), "latin1");
        entry.crlfToLfEqualsGitBlob = crlfToLf.equals(gitBlob);
        if (!entry.crlfToLfEqualsGitBlob) {
          errors.push(`Verification file ${name} does not match Git blob ${gitRef}:public/${name} even after in-memory CRLF->LF`);
          entry.ok = false;
        }
      } catch {
        // Repo might be a synthetic test repo without this ref/file
        entry.gitComparison = "unavailable";
      }
    }
    results.push(entry);
  }

  return { ok: errors.length === 0, files: results, errors };
}

export function collectProvenance(repoRoot, extra = {}) {
  const pkgJsonPath = path.join(repoRoot, "package.json");
  const lockPath = path.join(repoRoot, "package-lock.json");
  const nextPkgPath = path.join(repoRoot, "node_modules", "next", "package.json");

  let gitHead = null;
  let gitTree = null;
  let gitBranch = null;
  let gitDirty = null;
  let sourceManifestDigest = null;
  let sourceFileCount = null;

  if (fs.existsSync(path.join(repoRoot, ".git"))) {
    try {
      gitHead = execFileSync("git", ["--no-optional-locks", "-C", repoRoot, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
      gitTree = execFileSync("git", ["--no-optional-locks", "-C", repoRoot, "rev-parse", "HEAD^{tree}"], { encoding: "utf8" }).trim();
      gitBranch = execFileSync("git", ["--no-optional-locks", "-C", repoRoot, "symbolic-ref", "--short", "-q", "HEAD"], { encoding: "utf8" }).trim();
      const statusOut = execFileSync("git", ["--no-optional-locks", "-C", repoRoot, "status", "--porcelain=v2", "-z", "--untracked-files=all"]);
      gitDirty = statusOut.length > 0;

      // Tracked + untracked (non-ignored) source file manifest digest so uncommitted work is captured
      const lsBuf = execFileSync("git", ["--no-optional-locks", "-C", repoRoot, "ls-files", "--cached", "--others", "--exclude-standard", "-z"]);
      const srcPaths = [...new Set(lsBuf.toString("utf8").split("\0").filter(Boolean))];
      const pairs = [];
      for (const rel of srcPaths) {
        const abs = path.join(repoRoot, rel);
        if (fs.existsSync(abs) && fs.lstatSync(abs).isFile()) {
          pairs.push([toPosix(rel), sha256File(abs)]);
        }
      }
      sourceFileCount = pairs.length;
      sourceManifestDigest = computePackagerDigest(pairs);
    } catch {
      // leave null if git metadata unavailable
    }
  }

  let nextVersion = null;
  if (fs.existsSync(nextPkgPath)) {
    try {
      nextVersion = JSON.parse(fs.readFileSync(nextPkgPath, "utf8")).version;
    } catch {}
  }

  let pkgName = null;
  let pkgVersion = null;
  if (fs.existsSync(pkgJsonPath)) {
    try {
      const pj = JSON.parse(fs.readFileSync(pkgJsonPath, "utf8"));
      pkgName = pj.name;
      pkgVersion = pj.version;
    } catch {}
  }

  return {
    generatedAt: new Date().toISOString(),
    platform: process.platform,
    arch: process.arch,
    nodeVersion: process.version,
    package: pkgName ? `${pkgName}@${pkgVersion}` : null,
    nextVersion,
    git: {
      head: gitHead,
      tree: gitTree,
      branch: gitBranch,
      dirty: gitDirty,
      sourceFileCount,
      sourceManifestDigest,
    },
    lockfileSha256: fs.existsSync(lockPath) ? sha256File(lockPath) : null,
    ...extra,
  };
}

export function parseCliArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok === "--") continue;
    if (tok.startsWith("--")) {
      const eq = tok.indexOf("=");
      if (eq !== -1) {
        const k = tok.slice(2, eq);
        const v = tok.slice(eq + 1);
        appendArg(args, k, v);
      } else {
        const k = tok.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith("--")) {
          appendArg(args, k, next);
          i++;
        } else {
          appendArg(args, k, true);
        }
      }
    } else {
      args._.push(tok);
    }
  }
  return args;
}

function appendArg(obj, key, value) {
  if (key in obj) {
    if (Array.isArray(obj[key])) obj[key].push(value);
    else obj[key] = [obj[key], value];
  } else {
    obj[key] = value;
  }
}
