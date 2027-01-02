import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  assertSafeDestination,
  checkVerificationFiles,
  collectProvenance,
  parseCliArgs,
  planPackagingFromInventory,
  scanDirectory,
  sha256Buffer,
  validateHostingConfig,
} from "./hosting-lib.mjs";

function defaultDestination() {
  const base = process.env.PORTFOLIO_RELEASE_ROOT || path.join(os.tmpdir(), "portfolio-hosting-releases");
  const stamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  const rand = crypto.randomBytes(4).toString("hex");
  return path.join(base, `candidate-${stamp}-${process.pid}-${rand}`);
}

export async function packageHosting(options = {}) {
  const repoRoot = path.resolve(options.repoRoot || process.cwd());
  const inputDir = path.resolve(options.input || path.join(repoRoot, "out"));
  const destRoot = path.resolve(options.dest || defaultDestination());
  const skipGitCheck = Boolean(options.skipGitCheck);

  const { realInput, destResolved } = assertSafeDestination(inputDir, destRoot);
  const destParent = path.dirname(destResolved);
  fs.mkdirSync(destParent, { recursive: true });

  // Validate reviewed Hosting config from repoRoot
  const fbJsonPath = path.join(repoRoot, "firebase.json");
  const fbRcPath = path.join(repoRoot, ".firebaserc");
  if (!fs.existsSync(fbJsonPath) || !fs.existsSync(fbRcPath)) {
    throw new Error(`Missing firebase.json or .firebaserc in repo root: ${repoRoot}`);
  }
  const fbJsonText = fs.readFileSync(fbJsonPath, "utf8");
  const fbRcText = fs.readFileSync(fbRcPath, "utf8");
  const configMeta = validateHostingConfig(fbJsonText, fbRcText);

  // 1. Scan raw input directory & plan lossless transformation
  const before = scanDirectory(realInput);
  if (before.caseCollisions.length > 0) {
    throw new Error(`Case collision(s) detected in input: ${JSON.stringify(before.caseCollisions)}`);
  }
  if (!before.files.has("sitemap.xml")) {
    throw new Error(`Input export missing sitemap.xml: ${realInput}`);
  }
  const sitemapXml = fs.readFileSync(path.join(realInput, "sitemap.xml"), "utf8");
  const plan = planPackagingFromInventory({
    files: before.files,
    dirs: before.dirs,
    sitemapXml,
    readBytes: (rel) => fs.readFileSync(path.join(realInput, rel)),
  });

  // 2. Stage in private directory on the same destination volume
  const stageDir = path.join(destParent, `.staging-${process.pid}-${crypto.randomBytes(6).toString("hex")}`);
  const stageHosting = path.join(stageDir, "hosting");
  const stageOut = path.join(stageHosting, "out");
  const stageEvidence = path.join(stageDir, "evidence");
  let finalized = false;

  try {
    fs.mkdirSync(stageDir, { recursive: false });
    fs.mkdirSync(stageOut, { recursive: true });
    fs.mkdirSync(stageEvidence, { recursive: false });

    // Exclusive copy of every file according to exact bijection plan
    const mapping = [];
    for (const [dstRel, meta] of plan.outputMap) {
      const srcAbs = path.join(realInput, meta.source);
      const dstAbs = path.join(stageOut, dstRel);
      fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
      const bytes = fs.readFileSync(srcAbs);
      if (bytes.length !== meta.size || sha256Buffer(bytes) !== meta.sha256) {
        throw new Error(`Input changed during packaging: ${meta.source}`);
      }
      fs.writeFileSync(dstAbs, bytes, { flag: "wx" });
      mapping.push({
        from: meta.source,
        to: dstRel,
        size: meta.size,
        sha256: meta.sha256,
        renamed: meta.source !== dstRel,
      });
    }
    mapping.sort((a, b) => (a.to < b.to ? -1 : a.to > b.to ? 1 : 0));

    // Write matching Hosting config beside out/ (never inside out/)
    fs.writeFileSync(path.join(stageHosting, "firebase.json"), fbJsonText, { flag: "wx" });
    fs.writeFileSync(path.join(stageHosting, ".firebaserc"), fbRcText, { flag: "wx" });

    // 3. Independently rescan input (stability check) & staged output
    const afterInput = scanDirectory(realInput);
    const inputAfterDigest = (() => {
      const pairs = [...afterInput.files.entries()].map(([k, v]) => [k, v.sha256]).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      return sha256Buffer(Buffer.from(JSON.stringify(pairs), "utf8"));
    })();
    if (inputAfterDigest !== plan.sourceDigest || afterInput.files.size !== before.files.size) {
      throw new Error("Input directory mutated while packaging was running");
    }

    const stagedScan = scanDirectory(stageOut);
    if (stagedScan.files.size !== plan.fileCount || stagedScan.totalBytes !== plan.totalBytes) {
      throw new Error(`Staged output size/count mismatch: got ${stagedScan.files.size}/${stagedScan.totalBytes}, expected ${plan.fileCount}/${plan.totalBytes}`);
    }
    for (const d of stagedScan.dirs) {
      if (/(^|\/)__next\.[^/]+(?:\/|$)/.test(d)) {
        throw new Error(`Nested __next.* directory remains in staged output: ${d}`);
      }
    }
    const stagedDigest = (() => {
      const pairs = [...stagedScan.files.entries()].map(([k, v]) => [k, v.sha256]).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      return sha256Buffer(Buffer.from(JSON.stringify(pairs), "utf8"));
    })();
    if (stagedDigest !== plan.outputDigest) {
      throw new Error(`Staged output digest mismatch: got ${stagedDigest}, expected ${plan.outputDigest}`);
    }

    // Check verification files (BOM, raw byte parity public -> raw -> packaged, optional Git blob CRLF/LF check)
    const verification = checkVerificationFiles({
      repoRoot: skipGitCheck ? null : repoRoot,
      rawDir: realInput,
      packagedDir: stageOut,
    });
    if (!verification.ok) {
      throw new Error(`Verification file check failed: ${verification.errors.join("; ")}`);
    }

    // Build evidence manifest (strictly outside hosting/out/)
    const provenance = collectProvenance(repoRoot, {
      buildId: options.buildId || null,
      routeCount: plan.routes.length,
      totalRouteCountWithNonIndexed: plan.allRoutes.length,
      assetCount: plan.fileCount,
      renameCount: plan.renames.length,
    });

    const manifest = {
      schemaVersion: 1,
      trustNote:
        "This unsigned local manifest detects accidental corruption and drift when paired with an externally recorded digest; it cannot by itself authenticate a maliciously replaced manifest and package.",
      candidateLayout: {
        publicDir: "hosting/out",
        firebaseConfig: "hosting/firebase.json",
        firebaserc: "hosting/.firebaserc",
        evidenceDir: "evidence",
      },
      sourceDigest: plan.sourceDigest,
      outputDigest: plan.outputDigest,
      fileCount: plan.fileCount,
      totalBytes: plan.totalBytes,
      routeCount: plan.routes.length,
      routes: plan.routes,
      nonIndexedHtmlRoutes: plan.nonIndexedHtmlRoutes,
      renamedCount: plan.renames.length,
      renames: plan.renames,
      hostingConfig: configMeta,
      verificationFiles: verification.files,
      provenance,
      files: mapping,
    };

    const manifestJson = JSON.stringify(manifest, null, 2) + "\n";
    const manifestSha = sha256Buffer(Buffer.from(manifestJson, "utf8"));
    fs.writeFileSync(path.join(stageEvidence, "package-manifest.json"), manifestJson, { flag: "wx" });
    fs.writeFileSync(path.join(stageEvidence, "manifest.sha256"), `${manifestSha}\n`, { flag: "wx" });
    fs.writeFileSync(path.join(stageEvidence, "digest.txt"), `${plan.outputDigest}\n`, { flag: "wx" });

    // Finalize atomically on the same volume
    if (fs.existsSync(destResolved)) {
      throw new Error(`Destination appeared concurrently: ${destResolved}`);
    }
    fs.renameSync(stageDir, destResolved);
    finalized = true;

    return {
      ok: true,
      candidateRoot: destResolved,
      hostingDir: path.join(destResolved, "hosting"),
      publicDir: path.join(destResolved, "hosting", "out"),
      evidenceDir: path.join(destResolved, "evidence"),
      manifestPath: path.join(destResolved, "evidence", "package-manifest.json"),
      manifestSha256: manifestSha,
      fileCount: plan.fileCount,
      totalBytes: plan.totalBytes,
      routeCount: plan.routes.length,
      renamedCount: plan.renames.length,
      sourceDigest: plan.sourceDigest,
      outputDigest: plan.outputDigest,
      renames: plan.renames,
    };
  } finally {
    if (!finalized && fs.existsSync(stageDir)) {
      try {
        fs.rmSync(stageDir, { recursive: true, force: true });
      } catch {
        // never fail over cleanup if primary error already thrown
      }
    }
  }
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));
  const result = await packageHosting({
    input: typeof args.input === "string" ? args.input : undefined,
    dest: typeof args.dest === "string" ? args.dest : undefined,
    repoRoot: typeof args["repo-root"] === "string" ? args["repo-root"] : undefined,
    skipGitCheck: Boolean(args["skip-git-check"]),
  });
  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(
      [
        `Packaged hosting candidate: ${result.candidateRoot}`,
        `  public:   ${result.publicDir}`,
        `  manifest: ${result.manifestPath}`,
        `  files:    ${result.fileCount} (${result.totalBytes} bytes)`,
        `  routes:   ${result.routeCount} (+_not-found)`,
        `  renamed:  ${result.renamedCount}`,
        `  source:   ${result.sourceDigest}`,
        `  digest:   ${result.outputDigest}`,
        `  manifestSha256: ${result.manifestSha256}`,
      ].join("\n"),
    );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(`package:hosting failed: ${err.message}`);
    process.exit(1);
  });
}
