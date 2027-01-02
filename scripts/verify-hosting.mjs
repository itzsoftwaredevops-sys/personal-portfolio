import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  CANONICAL_ORIGIN,
  checkVerificationFiles,
  computePackagerDigest,
  expectedPageHtmlPath,
  expectedPagePayloadParts,
  isLoopbackOrigin,
  isValidSha256Hex,
  parseCliArgs,
  parseSitemap,
  scanDirectory,
  sha256Buffer,
  validateHostingConfig,
  VERIFICATION_FILES,
} from "./hosting-lib.mjs";
import { verifyExport } from "./verify-export.mjs";

async function verifyLoopbackOrigins(origins, publicDir, routes) {
  const serverResults = [];
  const errors = [];

  for (const rawOrigin of origins) {
    if (!isLoopbackOrigin(rawOrigin)) {
      throw new Error(`Refusing non-loopback origin (local verifier allows http://127.0.0.1, localhost, or [::1] only): ${rawOrigin}`);
    }
    const origin = new URL(rawOrigin).origin;
    const srv = {
      origin,
      canonicalsChecked: 0,
      canonicalFailures: [],
      rscChecked: 0,
      rscFailures: [],
      assetsChecked: 0,
      assetFailures: [],
      verificationFiles: {},
      missingRouteStatus: null,
      missingTxtStatus: null,
      evidenceExposureStatus: null,
    };

    // 1. Canonical pages + dotted RSC payloads
    for (const route of routes) {
      const urlPath = route ? `/${route}` : "/";
      const res = await fetch(`${origin}${urlPath}`, { redirect: "manual", signal: AbortSignal.timeout(10000) });
      const html = await res.text();
      const h1Count = (html.match(/<h1[\s>]/g) || []).length;
      const cMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/);
      const gotCanon = cMatch ? cMatch[1].replace(/\/$/, "") : null;
      const expectedCanon = route ? `${CANONICAL_ORIGIN}/${route}` : CANONICAL_ORIGIN;
      const ldMatches = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
      let ldValid = ldMatches.length > 0;
      for (const m of ldMatches) {
        try { JSON.parse(m[1]); } catch { ldValid = false; }
      }
      if (res.status === 200 && h1Count === 1 && gotCanon === expectedCanon && ldValid) {
        srv.canonicalsChecked++;
      } else {
        srv.canonicalFailures.push({ path: urlPath, status: res.status, h1Count, gotCanon, expectedCanon, ldValid });
      }

      const rscRel = (route ? `${route}/` : "") + expectedPagePayloadParts(route).join(".");
      const localBytes = fs.readFileSync(path.join(publicDir, rscRel));
      const rscRes = await fetch(`${origin}/${rscRel}`, { redirect: "manual", signal: AbortSignal.timeout(10000) });
      const liveBytes = Buffer.from(await rscRes.arrayBuffer());
      const contentType = rscRes.headers.get("content-type") || "";
      if (
        rscRes.status === 200 &&
        contentType.toLowerCase().includes("text/plain") &&
        liveBytes.equals(localBytes)
      ) {
        srv.rscChecked++;
      } else {
        srv.rscFailures.push({
          rscRel,
          status: rscRes.status,
          contentType,
          localBytes: localBytes.length,
          liveBytes: liveBytes.length,
          shaMatch: sha256Buffer(liveBytes) === sha256Buffer(localBytes),
        });
      }
    }

    // 2. Verification files (direct 200 Bing XML; safe same-origin loopback redirect allowed for Google HTML)
    for (const vf of VERIFICATION_FILES) {
      const localBytes = fs.readFileSync(path.join(publicDir, vf));
      const isBing = vf === "BingSiteAuth.xml";
      const r1 = await fetch(`${origin}/${vf}`, { redirect: "manual", signal: AbortSignal.timeout(10000) });
      let finalRes = r1;
      let redirectLocation = r1.headers.get("location");
      if (!isBing && (r1.status === 301 || r1.status === 302) && redirectLocation) {
        const dest = new URL(redirectLocation, origin);
        if (dest.origin !== origin) {
          errors.push(`${origin}/${vf}: unsafe cross-origin redirect to ${dest.origin}`);
          srv.verificationFiles[vf] = { ok: false, error: "cross_origin_redirect" };
          continue;
        }
        finalRes = await fetch(dest.toString(), { redirect: "manual", signal: AbortSignal.timeout(10000) });
      }
      const liveBytes = Buffer.from(await finalRes.arrayBuffer());
      const ok = (isBing ? r1.status === 200 : true) && finalRes.status === 200 && liveBytes.equals(localBytes);
      srv.verificationFiles[vf] = {
        ok,
        initialStatus: r1.status,
        redirectLocation,
        finalStatus: finalRes.status,
        bytes: liveBytes.length,
        sha256: sha256Buffer(liveBytes),
      };
      if (!ok) errors.push(`${origin}/${vf}: verification byte/status mismatch`);
    }

    // 3. Key static assets byte parity
    const checkAssets = [
      "sitemap.xml",
      "robots.txt",
      "feed.xml",
      "favicon.ico",
      "icon.png",
      "apple-icon.png",
      "portraits/black.webp",
      "portraits/cream.webp",
      "portraits/white.webp",
    ];
    for (const rel of checkAssets) {
      const abs = path.join(publicDir, rel);
      if (!fs.existsSync(abs)) {
        srv.assetFailures.push({ rel, reason: "missing_in_candidate" });
        continue;
      }
      const localBytes = fs.readFileSync(abs);
      const r = await fetch(`${origin}/${rel}`, { redirect: "manual", signal: AbortSignal.timeout(10000) });
      const liveBytes = Buffer.from(await r.arrayBuffer());
      if (r.status === 200 && liveBytes.equals(localBytes)) {
        srv.assetsChecked++;
      } else {
        srv.assetFailures.push({ rel, status: r.status, localLen: localBytes.length, liveLen: liveBytes.length });
      }
    }

    // 4. Genuine 404 probes & evidence non-exposure check
    const rMissRoute = await fetch(`${origin}/nonexistent-verify-hosting-probe`, { redirect: "manual", signal: AbortSignal.timeout(10000) });
    srv.missingRouteStatus = rMissRoute.status;
    const rMissTxt = await fetch(`${origin}/projects/__next.nonexistent.txt`, { redirect: "manual", signal: AbortSignal.timeout(10000) });
    srv.missingTxtStatus = rMissTxt.status;
    const rEvidence = await fetch(`${origin}/evidence/package-manifest.json`, { redirect: "manual", signal: AbortSignal.timeout(10000) });
    srv.evidenceExposureStatus = rEvidence.status;

    if (srv.canonicalFailures.length > 0) errors.push(`${origin}: ${srv.canonicalFailures.length} canonical check failure(s)`);
    if (srv.rscFailures.length > 0) errors.push(`${origin}: ${srv.rscFailures.length} RSC payload failure(s)`);
    if (srv.assetFailures.length > 0) errors.push(`${origin}: ${srv.assetFailures.length} asset failure(s)`);
    if (srv.missingRouteStatus !== 404) errors.push(`${origin}: expected 404 on missing route, got ${srv.missingRouteStatus}`);
    if (srv.missingTxtStatus !== 404) errors.push(`${origin}: expected 404 on missing .txt probe, got ${srv.missingTxtStatus}`);
    if (srv.evidenceExposureStatus !== 404) errors.push(`${origin}: /evidence/package-manifest.json must return 404, got ${srv.evidenceExposureStatus}`);

    serverResults.push(srv);
  }

  return { ok: errors.length === 0, servers: serverResults, errors };
}

export async function verifyHosting(options = {}) {
  if (!options.candidate) {
    throw new Error("Explicit --candidate <absolute candidate root> is required");
  }
  const candidateRoot = path.resolve(options.candidate);
  const errors = [];
  const warnings = [];

  if (!fs.existsSync(candidateRoot)) {
    throw new Error(`Candidate directory does not exist: ${candidateRoot}`);
  }
  if (fs.lstatSync(candidateRoot).isSymbolicLink()) {
    throw new Error(`Candidate root must not be a symlink/junction: ${candidateRoot}`);
  }

  const hostingDir = path.join(candidateRoot, "hosting");
  const publicDir = path.join(hostingDir, "out");
  const evidenceDir = path.join(candidateRoot, "evidence");
  const manifestPath = path.join(evidenceDir, "package-manifest.json");
  const manifestShaPath = path.join(evidenceDir, "manifest.sha256");
  const digestPath = path.join(evidenceDir, "digest.txt");
  const fbJsonPath = path.join(hostingDir, "firebase.json");
  const fbRcPath = path.join(hostingDir, ".firebaserc");

  for (const req of [hostingDir, publicDir, evidenceDir, manifestPath, manifestShaPath, digestPath, fbJsonPath, fbRcPath]) {
    if (!fs.existsSync(req)) {
      errors.push(`Missing required candidate entry: ${req}`);
    }
  }
  if (errors.length > 0) {
    return { ok: false, candidateRoot, errors, warnings };
  }

  // Ensure no evidence files leaked inside hosting/out
  for (const leaked of ["evidence", "package-manifest.json", "manifest.sha256", "digest.txt", "firebase.json", ".firebaserc"]) {
    if (fs.existsSync(path.join(publicDir, leaked))) {
      errors.push(`Unexpected non-public file/folder inside hosting/out: ${leaked}`);
    }
  }

  // 1. Validate hosting config
  let configMeta = null;
  try {
    configMeta = validateHostingConfig(fs.readFileSync(fbJsonPath, "utf8"), fs.readFileSync(fbRcPath, "utf8"));
  } catch (e) {
    errors.push(`Hosting config validation failed: ${e.message}`);
  }

  // 2. Validate manifest integrity
  const manifestBytes = fs.readFileSync(manifestPath);
  const actualManifestSha = sha256Buffer(manifestBytes);
  const recordedManifestSha = fs.readFileSync(manifestShaPath, "utf8").trim();
  const recordedDigest = fs.readFileSync(digestPath, "utf8").trim();

  if (!isValidSha256Hex(recordedManifestSha) || recordedManifestSha !== actualManifestSha) {
    errors.push(`manifest.sha256 mismatch: file=${recordedManifestSha} actual=${actualManifestSha}`);
  }
  if (options.expectedManifestSha256 && actualManifestSha !== options.expectedManifestSha256.trim().toLowerCase()) {
    errors.push(`manifest SHA-256 does not match --expected-manifest-sha256`);
  }

  let manifest = null;
  try {
    manifest = JSON.parse(manifestBytes.toString("utf8"));
  } catch (e) {
    errors.push(`Corrupt package-manifest.json: ${e.message}`);
    return { ok: false, candidateRoot, errors, warnings };
  }

  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.files)) {
    errors.push("Unsupported or malformed package-manifest.json schema");
  }
  if (configMeta && manifest.hostingConfig) {
    if (configMeta.firebaseJsonSha256 !== manifest.hostingConfig.firebaseJsonSha256) {
      errors.push("hosting/firebase.json hash differs from manifest");
    }
    if (configMeta.firebasercSha256 !== manifest.hostingConfig.firebasercSha256) {
      errors.push("hosting/.firebaserc hash differs from manifest");
    }
  }

  // 3. Independent disk rescan & digest recomputation
  const scan = scanDirectory(publicDir);
  if (scan.caseCollisions.length > 0) {
    errors.push(`Case collisions in hosting/out: ${JSON.stringify(scan.caseCollisions)}`);
  }
  for (const d of scan.dirs) {
    if (/(^|\/)__next\.[^/]+(?:\/|$)/.test(d)) {
      errors.push(`Residual nested __next.* directory in hosting/out: ${d}`);
    }
  }

  const actualPairs = [...scan.files.entries()].map(([k, v]) => [k, v.sha256]);
  const actualDigest = computePackagerDigest(actualPairs);

  if (actualDigest !== recordedDigest) {
    errors.push(`digest.txt mismatch: recorded=${recordedDigest} actual=${actualDigest}`);
  }
  if (actualDigest !== manifest.outputDigest) {
    errors.push(`package-manifest.json outputDigest mismatch: manifest=${manifest.outputDigest} actual=${actualDigest}`);
  }
  if (options.expectedDigest && actualDigest !== options.expectedDigest.trim().toLowerCase()) {
    errors.push(`Actual output digest ${actualDigest} does not match --expected-digest ${options.expectedDigest}`);
  }
  if (scan.files.size !== manifest.fileCount) {
    errors.push(`File count mismatch: manifest=${manifest.fileCount} actual=${scan.files.size}`);
  }
  if (scan.totalBytes !== manifest.totalBytes) {
    errors.push(`Total byte size mismatch: manifest=${manifest.totalBytes} actual=${scan.totalBytes}`);
  }

  // Check per-file manifest entries match actual disk
  const manifestFileMap = new Map();
  for (const entry of manifest.files || []) {
    if (manifestFileMap.has(entry.to)) {
      errors.push(`Duplicate target in manifest: ${entry.to}`);
    }
    manifestFileMap.set(entry.to, entry);
    const actual = scan.files.get(entry.to);
    if (!actual) {
      errors.push(`Missing packaged file listed in manifest: ${entry.to}`);
    } else if (actual.size !== entry.size || actual.sha256 !== entry.sha256) {
      errors.push(`Content mismatch for ${entry.to}: manifest=${entry.sha256} actual=${actual.sha256}`);
    }
  }
  for (const rel of scan.files.keys()) {
    if (!manifestFileMap.has(rel)) {
      errors.push(`Extra unlisted file found in hosting/out: ${rel}`);
    }
  }

  // 4. Validate sitemap routes, HTML, dotted RSC payloads & non-empty/non-HTML checks
  let routes = [];
  if (!scan.files.has("sitemap.xml")) {
    errors.push("Missing hosting/out/sitemap.xml");
  } else {
    try {
      routes = parseSitemap(fs.readFileSync(path.join(publicDir, "sitemap.xml"), "utf8"));
      for (const route of [...routes, "_not-found"]) {
        if (route !== "_not-found" && !expectedPageHtmlPath(route, scan.files)) {
          errors.push(`Missing HTML file for route: ${route || "/"}`);
        }
        const rscRel = (route ? `${route}/` : "") + expectedPagePayloadParts(route).join(".");
        if (!scan.files.has(rscRel)) {
          errors.push(`Missing dotted RSC payload: ${rscRel}`);
          continue;
        }
        const buf = fs.readFileSync(path.join(publicDir, rscRel));
        if (buf.length === 0 || /^\s*<(?:!doctype|html)/i.test(buf.subarray(0, 160).toString("utf8"))) {
          errors.push(`Invalid RSC payload (empty or HTML): ${rscRel}`);
        }
      }
    } catch (e) {
      errors.push(`Sitemap/RSC check failed: ${e.message}`);
    }
  }

  // 5. Export SEO/metadata validation against hosting/out
  const exportCheck = verifyExport(publicDir);
  if (!exportCheck.ok) {
    for (const err of exportCheck.errors) errors.push(`verify-export: ${err}`);
  }
  for (const w of exportCheck.warnings) warnings.push(`verify-export: ${w}`);

  // 6. Optional verification-file comparison vs repoRoot/public & Git blob
  let verificationFilesCheck = null;
  if (options.repoRoot) {
    const repoRoot = path.resolve(options.repoRoot);
    const rawDir = fs.existsSync(path.join(repoRoot, "public")) ? path.join(repoRoot, "public") : publicDir;
    verificationFilesCheck = checkVerificationFiles({
      repoRoot,
      rawDir,
      packagedDir: publicDir,
    });
    if (!verificationFilesCheck.ok) {
      for (const err of verificationFilesCheck.errors) errors.push(`verification-files: ${err}`);
    }
  }

  // 7. Optional loopback HTTP dual-server validation
  const origins = options.origins || [];
  let httpCheck = null;
  if (origins.length > 0 && errors.length === 0) {
    httpCheck = await verifyLoopbackOrigins(origins, publicDir, routes);
    if (!httpCheck.ok) {
      for (const err of httpCheck.errors) errors.push(`http: ${err}`);
    }
  } else if (origins.length > 0) {
    warnings.push("Skipped live loopback HTTP checks because static integrity verification failed.");
  }

  const result = {
    ok: errors.length === 0,
    candidateRoot,
    publicDir,
    fileCount: scan.files.size,
    totalBytes: scan.totalBytes,
    routeCount: routes.length,
    outputDigest: actualDigest,
    manifestSha256: actualManifestSha,
    trustNote:
      "Unsigned local manifest check only: confirms internal consistency and any supplied --expected-digest / --expected-manifest-sha256.",
    exportCheck: {
      pagesChecked: exportCheck.pagesChecked,
      canonicalsVerified: exportCheck.canonicalsVerified,
      errorsCount: exportCheck.errorsCount,
      warningsCount: exportCheck.warningsCount,
    },
    verificationFilesCheck,
    httpCheck,
    errors,
    warnings,
  };

  if (options.report) {
    const rp = path.resolve(options.report);
    fs.mkdirSync(path.dirname(rp), { recursive: true });
    fs.writeFileSync(rp, JSON.stringify(result, null, 2) + "\n", "utf8");
  }

  return result;
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));
  const rawOrigins = args.origin ? (Array.isArray(args.origin) ? args.origin : [args.origin]) : [];
  const result = await verifyHosting({
    candidate: typeof args.candidate === "string" ? args.candidate : undefined,
    expectedDigest: typeof args["expected-digest"] === "string" ? args["expected-digest"] : undefined,
    expectedManifestSha256:
      typeof args["expected-manifest-sha256"] === "string" ? args["expected-manifest-sha256"] : undefined,
    repoRoot: typeof args["repo-root"] === "string" ? args["repo-root"] : undefined,
    origins: rawOrigins,
    report: typeof args.report === "string" ? args.report : undefined,
  });

  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(
      [
        `verify:hosting: ${result.ok ? "PASS" : "FAIL"} (${result.candidateRoot})`,
        `  files:   ${result.fileCount} (${result.totalBytes} bytes)`,
        `  routes:  ${result.routeCount} (+_not-found)`,
        `  digest:  ${result.outputDigest}`,
        `  manifestSha256: ${result.manifestSha256}`,
        ...(result.httpCheck
          ? result.httpCheck.servers.map(
              (s) =>
                `  server ${s.origin}: canonicals=${s.canonicalsChecked}/${result.routeCount} rsc=${s.rscChecked}/${result.routeCount} assets=${s.assetsChecked} 404=${s.missingRouteStatus}/${s.missingTxtStatus} evidence404=${s.evidenceExposureStatus}`,
            )
          : []),
        ...(result.errors.length ? [`  errors:\n    - ${result.errors.join("\n    - ")}`] : []),
      ].join("\n"),
    );
  }

  if (!result.ok) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(`verify:hosting failed: ${err.message}`);
    process.exit(1);
  });
}
