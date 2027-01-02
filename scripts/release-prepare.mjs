import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { collectProvenance, parseCliArgs, validateHostingConfig } from "./hosting-lib.mjs";
import { packageHosting } from "./package-hosting.mjs";
import { verifyHosting } from "./verify-hosting.mjs";

export const FORBIDDEN_SUBCOMMANDS = [
  "firebase",
  "deploy",
  "push",
  "publish",
  "release",
  "gh",
  "vercel",
  "netlify",
  "npm",
  "npx",
];

export function assertCommandAllowed(binary, args = []) {
  const base = path.basename(binary).toLowerCase();
  if (base !== "node" && base !== "node.exe") {
    throw new Error(`release:prepare refuses non-Node executable: ${binary}`);
  }
  const joined = [binary, ...args].join(" ").toLowerCase();
  if (/(^|\s)(firebase|deploy|vercel|netlify)(\s|$)/.test(joined)) {
    throw new Error(`release:prepare refuses deployment-related command: ${joined}`);
  }
  if (/(^|\s)git(\s|$)/.test(joined) && /\bpush\b/.test(joined)) {
    throw new Error(`release:prepare refuses git push command: ${joined}`);
  }
}

function defaultCandidateDest() {
  const base = process.env.PORTFOLIO_RELEASE_ROOT || path.join(os.tmpdir(), "portfolio-hosting-releases");
  const stamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 14);
  const rand = crypto.randomBytes(4).toString("hex");
  return path.join(base, `release-${stamp}-${process.pid}-${rand}`);
}

function runNodeStep(args, { cwd, env, activeChildren }) {
  assertCommandAllowed(process.execPath, args);
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, {
      cwd,
      env: { ...process.env, ...env },
      stdio: ["ignore", "pipe", "pipe"],
      shell: false,
    });
    activeChildren.add(child);
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", (err) => {
      activeChildren.delete(child);
      reject(err);
    });
    child.on("close", (code, signal) => {
      activeChildren.delete(child);
      resolve({ code: code ?? 1, signal, stdout, stderr });
    });
  });
}

function listTestFiles(scriptsDir) {
  return fs
    .readdirSync(scriptsDir)
    .filter((n) => n.endsWith(".test.mjs"))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .map((n) => path.join(scriptsDir, n));
}

export async function runReleasePrepare(options = {}) {
  if (process.env.PORTFOLIO_RELEASE_PREPARE_ACTIVE === "1" && !options._allowNestedForTests) {
    throw new Error("Recursive release:prepare invocation detected and blocked");
  }

  const repoRoot = path.resolve(options.repoRoot || process.cwd());
  const destRoot = path.resolve(options.dest || defaultCandidateDest());
  const rawOutDir = path.join(repoRoot, "out");
  const nextCacheDir = path.join(repoRoot, ".next");
  const scriptsDir = path.join(repoRoot, "scripts");
  const stepRunner = options.stepRunner || runNodeStep;
  const skipGitCheck = Boolean(options.skipGitCheck);

  if (fs.existsSync(destRoot)) {
    throw new Error(`Candidate destination already exists: ${destRoot}`);
  }

  const steps = [];
  const activeChildren = new Set();
  const cleanupChildren = () => {
    for (const c of activeChildren) {
      try { c.kill("SIGTERM"); } catch {}
    }
  };
  const onSig = () => {
    cleanupChildren();
    process.exit(130);
  };
  process.once("SIGINT", onSig);
  process.once("SIGTERM", onSig);

  async function execStep(name, fn) {
    const t0 = Date.now();
    try {
      const detail = await fn();
      const rec = { step: name, ok: true, durationMs: Date.now() - t0, ...detail };
      steps.push(rec);
      return rec;
    } catch (err) {
      steps.push({ step: name, ok: false, durationMs: Date.now() - t0, error: err.message });
      throw err;
    }
  }

  const childEnv = { PORTFOLIO_RELEASE_PREPARE_ACTIVE: "1" };

  try {
    // 1. Preflight
    await execStep("preflight", async () => {
      for (const req of ["package.json", "firebase.json", ".firebaserc", "next.config.ts"]) {
        if (!fs.existsSync(path.join(repoRoot, req))) {
          throw new Error(`Missing required repository file: ${req}`);
        }
      }
      validateHostingConfig(
        fs.readFileSync(path.join(repoRoot, "firebase.json"), "utf8"),
        fs.readFileSync(path.join(repoRoot, ".firebaserc"), "utf8"),
      );
      if (!options.stepRunner) {
        for (const bin of [
          "node_modules/eslint/bin/eslint.js",
          "node_modules/typescript/bin/tsc",
          "node_modules/next/dist/bin/next",
        ]) {
          if (!fs.existsSync(path.join(repoRoot, bin))) {
            throw new Error(`Missing local tool entrypoint: ${bin}`);
          }
        }
      }
      return { repoRoot, destRoot };
    });

    // 2. Clean stale worktree-local build output BEFORE build so a failed build can never reuse old out/
    const runNonce = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
    await execStep("clean-local-build-output", async () => {
      const removed = [];
      for (const d of [nextCacheDir, rawOutDir]) {
        if (fs.existsSync(d)) {
          fs.rmSync(d, { recursive: true, force: true });
          removed.push(path.basename(d));
        }
      }
      return { removed, runNonce };
    });

    // 3. Unit tests BEFORE build
    await execStep("unit-tests", async () => {
      const testFiles = listTestFiles(scriptsDir);
      if (testFiles.length === 0) throw new Error("No scripts/*.test.mjs files found");
      const r = await stepRunner(["--test", ...testFiles], { cwd: repoRoot, env: childEnv, activeChildren });
      if (r.code !== 0) {
        throw new Error(`Unit tests failed (exit ${r.code}):\n${(r.stdout + r.stderr).slice(-2000)}`);
      }
      return { exitCode: r.code, testFiles: testFiles.map((f) => path.basename(f)) };
    });

    // 4. Lint
    await execStep("lint", async () => {
      const r = await stepRunner([path.join(repoRoot, "node_modules/eslint/bin/eslint.js")], {
        cwd: repoRoot,
        env: childEnv,
        activeChildren,
      });
      if (r.code !== 0) {
        throw new Error(`ESLint failed (exit ${r.code}):\n${(r.stdout + r.stderr).slice(-2000)}`);
      }
      return { exitCode: r.code };
    });

    // 5. Typecheck
    await execStep("typecheck", async () => {
      const r = await stepRunner([path.join(repoRoot, "node_modules/typescript/bin/tsc"), "--noEmit"], {
        cwd: repoRoot,
        env: childEnv,
        activeChildren,
      });
      if (r.code !== 0) {
        throw new Error(`TypeScript check failed (exit ${r.code}):\n${(r.stdout + r.stderr).slice(-2000)}`);
      }
      return { exitCode: r.code };
    });

    // 6. Fresh Next.js build (never reuse stale out/)
    let buildId = null;
    const buildStartMs = Date.now();
    await execStep("build", async () => {
      const r = await stepRunner([path.join(repoRoot, "node_modules/next/dist/bin/next"), "build"], {
        cwd: repoRoot,
        env: childEnv,
        activeChildren,
      });
      if (r.code !== 0) {
        throw new Error(`Next.js build failed (exit ${r.code}); refusing to package any partial or stale out/:\n${(r.stdout + r.stderr).slice(-2500)}`);
      }
      if (!fs.existsSync(rawOutDir) || !fs.existsSync(path.join(rawOutDir, "index.html"))) {
        throw new Error("Build exited 0 but fresh out/index.html is missing");
      }
      const stat = fs.statSync(path.join(rawOutDir, "index.html"));
      if (stat.mtimeMs < buildStartMs - 2000) {
        throw new Error("out/index.html predates the current build step (stale output detected)");
      }
      const buildIdFile = path.join(nextCacheDir, "BUILD_ID");
      if (fs.existsSync(buildIdFile)) {
        buildId = fs.readFileSync(buildIdFile, "utf8").trim();
      }
      return { exitCode: r.code, buildId };
    });

    // 7. Raw export verification
    await execStep("verify-raw-export", async () => {
      const r = await stepRunner([path.join(scriptsDir, "verify-export.mjs"), "--out", rawOutDir], {
        cwd: repoRoot,
        env: childEnv,
        activeChildren,
      });
      if (r.code !== 0) {
        throw new Error(`Raw export verification failed (exit ${r.code}):\n${(r.stdout + r.stderr).slice(-2000)}`);
      }
      return { exitCode: r.code };
    });

    // 8. Package candidate
    const pkgResult = await execStep("package-hosting", async () => {
      const p = await packageHosting({
        input: rawOutDir,
        dest: destRoot,
        repoRoot,
        buildId,
        skipGitCheck,
      });
      return p;
    });

    // 9. Independent local verification
    const verifyReportPath = path.join(pkgResult.evidenceDir, "verify-report.json");
    const verifyResult = await execStep("verify-hosting", async () => {
      const v = await verifyHosting({
        candidate: pkgResult.candidateRoot,
        expectedDigest: pkgResult.outputDigest,
        expectedManifestSha256: pkgResult.manifestSha256,
        repoRoot: skipGitCheck ? undefined : repoRoot,
        report: verifyReportPath,
      });
      if (!v.ok) {
        throw new Error(`Independent verification failed: ${v.errors.join("; ")}`);
      }
      return {
        fileCount: v.fileCount,
        totalBytes: v.totalBytes,
        outputDigest: v.outputDigest,
        manifestSha256: v.manifestSha256,
        reportPath: verifyReportPath,
      };
    });

    const report = {
      ok: true,
      runNonce,
      candidateRoot: pkgResult.candidateRoot,
      hostingDir: pkgResult.hostingDir,
      publicDir: pkgResult.publicDir,
      evidenceDir: pkgResult.evidenceDir,
      manifestPath: pkgResult.manifestPath,
      manifestSha256: pkgResult.manifestSha256,
      sourceDigest: pkgResult.sourceDigest,
      outputDigest: pkgResult.outputDigest,
      fileCount: pkgResult.fileCount,
      totalBytes: pkgResult.totalBytes,
      routeCount: pkgResult.routeCount,
      renamedCount: pkgResult.renamedCount,
      buildId,
      provenance: collectProvenance(repoRoot, { buildId }),
      steps: steps.map((s) => ({ step: s.step, ok: s.ok, durationMs: s.durationMs, exitCode: s.exitCode ?? 0 })),
      verifyReportPath: verifyResult.reportPath,
    };
    const reportPath = path.join(pkgResult.evidenceDir, "release-prepare-report.json");
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");
    return { ...report, releasePrepareReportPath: reportPath };
  } finally {
    cleanupChildren();
    process.removeListener("SIGINT", onSig);
    process.removeListener("SIGTERM", onSig);
  }
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));
  const result = await runReleasePrepare({
    repoRoot: typeof args["repo-root"] === "string" ? args["repo-root"] : undefined,
    dest: typeof args.dest === "string" ? args.dest : undefined,
    skipGitCheck: Boolean(args["skip-git-check"]),
  });
  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(
      [
        `release:prepare: PASS`,
        `  candidate: ${result.candidateRoot}`,
        `  public:    ${result.publicDir}`,
        `  manifest:  ${result.manifestPath}`,
        `  report:    ${result.releasePrepareReportPath}`,
        `  files:     ${result.fileCount} (${result.totalBytes} bytes)`,
        `  routes:    ${result.routeCount} (+_not-found)`,
        `  renamed:   ${result.renamedCount}`,
        `  buildId:   ${result.buildId ?? "n/a"}`,
        `  digest:    ${result.outputDigest}`,
        `  manifestSha256: ${result.manifestSha256}`,
        `  steps:`,
        ...result.steps.map((s) => `    - ${s.step}: ${s.ok ? "ok" : "FAIL"} (${s.durationMs}ms)`),
      ].join("\n"),
    );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(`release:prepare failed: ${err.message}`);
    process.exit(1);
  });
}
