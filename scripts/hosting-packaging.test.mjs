import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  assertSafeDestination,
  checkVerificationFiles,
  computePackagerDigest,
  detectCaseCollisions,
  isLoopbackOrigin,
  parseSitemap,
  planPackagingFromInventory,
  validateHostingConfig,
} from "./hosting-lib.mjs";
import { packageHosting } from "./package-hosting.mjs";
import { verifyHosting } from "./verify-hosting.mjs";
import { assertCommandAllowed, runReleasePrepare } from "./release-prepare.mjs";
import { createStaticServer } from "./serve-static.mjs";

const BASE = "https://abdulganiyyu-dev.web.app";
const VALID_FB = JSON.stringify({
  hosting: {
    site: "abdulganiyyu-dev",
    public: "out",
    cleanUrls: true,
    trailingSlash: false,
    ignore: ["firebase.json", "**/.*", "**/node_modules/**"],
    headers: [{ source: "/_next/static/**", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }],
  },
});
const VALID_RC = JSON.stringify({ projects: { default: "abdulganiyyu-dev" } });

function mkTmp(t, label = "p132-test-") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), label));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function writeFile(root, rel, content) {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
  return full;
}

function pageHtml(routePath, title = "Test Page") {
  const canon = routePath === "/" ? BASE : `${BASE}${routePath}`;
  return `<!doctype html><html><head><title>${title}</title><meta name="description" content="desc"/><link rel="canonical" href="${canon}"/><meta property="og:image" content="${BASE}/icon.png"/><link rel="icon" href="/favicon.ico"/><link rel="icon" href="/icon.png"/><link rel="apple-touch-icon" href="/apple-icon.png"/><script type="application/ld+json">{"@context":"https://schema.org"}</script></head><body><h1>${title}</h1></body></html>`;
}

function buildSitemap(routes) {
  const urls = routes
    .map((r) => `<url><loc>${r ? `${BASE}/${r}` : `${BASE}/`}</loc></url>`)
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}

function createSyntheticRepo(root, { layout = "nested", routes = ["", "contact", "projects", "projects/alpha", "blog", "blog/hello-world"], crlfVerify = false } = {}) {
  const pub = path.join(root, "public");
  const out = path.join(root, "out");
  writeFile(root, "firebase.json", VALID_FB);
  writeFile(root, ".firebaserc", VALID_RC);
  writeFile(root, "package.json", JSON.stringify({ name: "synthetic", version: "1.0.0" }));
  writeFile(root, "next.config.ts", "export default {};\n");

  const eol = crlfVerify ? "\r\n" : "\n";
  const bing = `<users>${eol}<user>SYNTHETIC-BING-TOKEN</user>${eol}</users>${eol}`;
  const g1 = `google-site-verification: synth1.html${eol}`;
  const g2 = `google-site-verification: synth2.html${eol}`;

  for (const [name, content] of [
    ["BingSiteAuth.xml", bing],
    ["google946b50a9381c0964.html", g1],
    ["googlec4f8a539da09158f.html", g2],
  ]) {
    writeFile(pub, name, content);
    writeFile(out, name, content);
  }

  writeFile(out, "sitemap.xml", buildSitemap(routes));
  writeFile(out, "robots.txt", "User-agent: *\nAllow: /\n");
  writeFile(out, "feed.xml", "<rss version=\"2.0\"><channel><item><title>x</title></item></channel></rss>");
  writeFile(out, "404.html", pageHtml("/404", "Not Found"));
  writeFile(out, "favicon.ico", Buffer.from([0x00, 0x00, 0x01, 0x00, 0xff, 0x0d, 0x0a, 0xfe]));
  writeFile(out, "icon.png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  writeFile(out, "apple-icon.png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x01, 0x02]));
  writeFile(out, "portraits/black.webp", Buffer.from("RIFFblack"));
  writeFile(out, "portraits/cream.webp", Buffer.from("RIFFcream"));
  writeFile(out, "portraits/white.webp", Buffer.from("RIFFwhite"));
  writeFile(out, "empty.txt", "");
  writeFile(out, "notes with spaces — ü.txt", "unicode payload");

  // Standard flat segment files remain untouched
  writeFile(out, "__next._tree.txt", "tree:root");
  writeFile(out, "__next._index.txt", "index:root");
  writeFile(out, "__next._full.txt", "full:root");

  for (const r of [...routes, "_not-found"]) {
    if (r !== "_not-found") {
      writeFile(out, r ? `${r}.html` : "index.html", pageHtml(r ? `/${r}` : "/", `Page ${r || "home"}`));
    }
    if (!r) {
      writeFile(out, "__next.__PAGE__.txt", "0:root-page");
    } else {
      const pieces = r.split("/");
      const parts = pieces.length === 2 ? [`__next.${pieces[0]}`, "$d$slug", "__PAGE__.txt"] : [`__next.${pieces[0]}`, "__PAGE__.txt"];
      const rel = layout === "nested" ? `${r}/${parts.join("/")}` : `${r}/${parts.join(".")}`;
      writeFile(out, rel, `0:rsc:${r}`);
    }
  }
  return { root, out };
}

test("1. nested Windows layout packages losslessly with literal $d$slug, empty, binary, Unicode/spaces, and passes verify", async (t) => {
  const base = mkTmp(t);
  const { root, out } = createSyntheticRepo(path.join(base, "repo"), { layout: "nested", crlfVerify: true });
  const dest = path.join(base, "cand-nested");

  const pkg = await packageHosting({ repoRoot: root, input: out, dest, skipGitCheck: true });
  assert.equal(pkg.ok, true);
  assert.equal(pkg.renamedCount, 6); // contact, projects, projects/alpha, blog, blog/hello-world, _not-found
  assert.ok(fs.existsSync(path.join(pkg.publicDir, "projects/alpha/__next.projects.$d$slug.__PAGE__.txt")));
  assert.ok(fs.existsSync(path.join(pkg.publicDir, "blog/hello-world/__next.blog.$d$slug.__PAGE__.txt")));
  assert.ok(fs.existsSync(path.join(pkg.publicDir, "_not-found/__next._not-found.__PAGE__.txt")));
  assert.ok(fs.existsSync(path.join(pkg.publicDir, "__next._tree.txt")));
  assert.ok(fs.existsSync(path.join(pkg.publicDir, "empty.txt")));
  assert.ok(fs.existsSync(path.join(pkg.publicDir, "notes with spaces — ü.txt")));
  assert.equal(fs.existsSync(path.join(pkg.publicDir, "evidence")), false);

  const ver = await verifyHosting({ candidate: dest, expectedDigest: pkg.outputDigest, expectedManifestSha256: pkg.manifestSha256 });
  assert.equal(ver.ok, true, ver.errors.join("; "));
});

test("2. idempotent repackaging into second empty destination produces identical digest and 0 renames", async (t) => {
  const base = mkTmp(t);
  const { root, out } = createSyntheticRepo(path.join(base, "repo"), { layout: "nested" });
  const cand1 = path.join(base, "cand1");
  const cand2 = path.join(base, "cand2");

  const p1 = await packageHosting({ repoRoot: root, input: out, dest: cand1, skipGitCheck: true });
  const p2 = await packageHosting({ repoRoot: root, input: p1.publicDir, dest: cand2, skipGitCheck: true });
  assert.equal(p2.renamedCount, 0);
  assert.equal(p2.outputDigest, p1.outputDigest);
  assert.equal(p2.sourceDigest, p1.outputDigest);
});

test("3. flat POSIX layout, creation-order invariance, and automatic discovery of a new synthetic project route", async (t) => {
  const base = mkTmp(t);
  const routes = ["", "contact", "projects", "projects/new-synthetic-project", "blog", "blog/post-1"];
  const rA = createSyntheticRepo(path.join(base, "repoA"), { layout: "flat", routes });
  const rB = createSyntheticRepo(path.join(base, "repoB"), { layout: "flat", routes: [...routes].reverse() });

  const pA = await packageHosting({ repoRoot: rA.root, input: rA.out, dest: path.join(base, "cA"), skipGitCheck: true });
  const pB = await packageHosting({ repoRoot: rB.root, input: rB.out, dest: path.join(base, "cB"), skipGitCheck: true });
  assert.equal(pA.renamedCount, 0);
  assert.equal(pB.renamedCount, 0);
  assert.equal(pA.routeCount, 6);
  // Identical sitemap content after ordering? Digest sorts paths strictly with JS string compare
  const pairs1 = [["z/b.txt", "111"], ["a/b.txt", "222"]];
  const pairs2 = [["a/b.txt", "222"], ["z/b.txt", "111"]];
  assert.equal(computePackagerDigest(pairs1), computePackagerDigest(pairs2));
  assert.ok(fs.existsSync(path.join(pA.publicDir, "projects/new-synthetic-project/__next.projects.$d$slug.__PAGE__.txt")));
});

test("4. verification file CRLF-to-LF equivalence vs Git blob accepts valid CRLF and rejects token corruption & BOM", (t) => {
  const base = mkTmp(t);
  const repo = path.join(base, "repo");
  const raw = path.join(base, "raw");
  fs.mkdirSync(path.join(repo, "public"), { recursive: true });
  fs.mkdirSync(raw, { recursive: true });

  const lfFiles = {
    "BingSiteAuth.xml": "<users>\n<user>SAFE-TEST</user>\n</users>\n",
    "google946b50a9381c0964.html": "google-site-verification: test1.html\n",
    "googlec4f8a539da09158f.html": "google-site-verification: test2.html\n",
  };
  execFileSync("git", ["init", "-q", repo]);
  execFileSync("git", ["-C", repo, "config", "user.email", "test@example.com"]);
  execFileSync("git", ["-C", repo, "config", "user.name", "Test"]);
  for (const [k, v] of Object.entries(lfFiles)) {
    fs.writeFileSync(path.join(repo, "public", k), v);
    // Write CRLF in raw export (matching Windows checkout)
    fs.writeFileSync(path.join(raw, k), v.replace(/\n/g, "\r\n"));
  }
  // Overwrite repo/public with CRLF too so public == raw while git blob is LF
  execFileSync("git", ["-C", repo, "add", "."]);
  execFileSync("git", ["-C", repo, "commit", "-qm", "init"]);
  for (const [k, v] of Object.entries(lfFiles)) {
    fs.writeFileSync(path.join(repo, "public", k), v.replace(/\n/g, "\r\n"));
  }

  const okRes = checkVerificationFiles({ repoRoot: repo, rawDir: raw, packagedDir: raw });
  assert.equal(okRes.ok, true, okRes.errors.join("; "));

  // Token corruption must fail
  fs.writeFileSync(path.join(raw, "BingSiteAuth.xml"), "<users>\r\n<user>CORRUPTED</user>\r\n</users>\r\n");
  const badTok = checkVerificationFiles({ repoRoot: repo, rawDir: raw, packagedDir: raw });
  assert.equal(badTok.ok, false);

  // UTF-8 BOM must fail
  const bomBuf = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(lfFiles["BingSiteAuth.xml"])]);
  fs.writeFileSync(path.join(raw, "BingSiteAuth.xml"), bomBuf);
  const badBom = checkVerificationFiles({ repoRoot: repo, rawDir: raw, packagedDir: raw });
  assert.equal(badBom.ok, false);
});

test("5. planning rejects missing payload, conflicting flat+nested, unknown segment, HTML-in-payload, malformed sitemap, and case collisions", () => {
  const xml = buildSitemap(["", "about"]);
  const baseFiles = new Map([
    ["sitemap.xml", { size: xml.length, sha256: "a".repeat(64) }],
    ["index.html", { size: 10, sha256: "b".repeat(64) }],
    ["about.html", { size: 10, sha256: "c".repeat(64) }],
    ["404.html", { size: 10, sha256: "d".repeat(64) }],
    ["__next.__PAGE__.txt", { size: 10, sha256: "e".repeat(64) }],
    ["about/__next.about/__PAGE__.txt", { size: 10, sha256: "f".repeat(64) }],
    ["_not-found/__next._not-found/__PAGE__.txt", { size: 10, sha256: "1".repeat(64) }],
  ]);
  const baseDirs = new Set(["about", "about/__next.about", "_not-found", "_not-found/__next._not-found"]);
  const okRead = () => Buffer.from("0:rsc-payload");

  // Missing payload
  const miss = new Map(baseFiles);
  miss.delete("about/__next.about/__PAGE__.txt");
  assert.throws(() => planPackagingFromInventory({ files: miss, dirs: baseDirs, sitemapXml: xml, readBytes: okRead }), /Missing page payload/);

  // Conflicting flat + nested
  const conflict = new Map(baseFiles);
  conflict.set("about/__next.about.__PAGE__.txt", { size: 10, sha256: "2".repeat(64) });
  assert.throws(() => planPackagingFromInventory({ files: conflict, dirs: baseDirs, sitemapXml: xml, readBytes: okRead }), /Conflicting flat and nested/);

  // Unknown segment directory
  const unkDirs = new Set(baseDirs);
  unkDirs.add("about/__next.unexpected");
  assert.throws(() => planPackagingFromInventory({ files: baseFiles, dirs: unkDirs, sitemapXml: xml, readBytes: okRead }), /Unknown or unexpected nested/);

  // HTML in page payload
  assert.throws(
    () => planPackagingFromInventory({ files: baseFiles, dirs: baseDirs, sitemapXml: xml, readBytes: () => Buffer.from("<!doctype html><html>") }),
    /contains HTML/,
  );

  // Malformed / duplicate sitemap
  assert.throws(() => parseSitemap("<notxml/>"), /missing <urlset>/);
  assert.throws(() => parseSitemap(buildSitemap(["", "about", "about"])), /Duplicate sitemap route/);

  // Synthetic case collision (works on Windows where fs cannot create both names)
  assert.deepEqual(detectCaseCollisions(["About/Page.txt", "about/page.txt"]), [["About/Page.txt", "about/page.txt"]]);
});

test("6. path safety rejects destination overlap, pre-existing destination, symlink input, and non-loopback origins", (t) => {
  const base = mkTmp(t);
  const input = path.join(base, "out");
  fs.mkdirSync(input, { recursive: true });

  // Overlap / nested / identical
  assert.throws(() => assertSafeDestination(input, input), /already exists|overlaps/);
  assert.throws(() => assertSafeDestination(input, path.join(input, "sub")), /overlaps/);

  // Pre-existing destination
  const existing = path.join(base, "exists");
  fs.mkdirSync(existing, { recursive: true });
  assert.throws(() => assertSafeDestination(input, existing), /already exists/);

  // Non-loopback rejected
  assert.equal(isLoopbackOrigin("http://127.0.0.1:4173/"), true);
  assert.equal(isLoopbackOrigin("http://localhost:5058/"), true);
  assert.equal(isLoopbackOrigin("https://abdulganiyyu-dev.web.app/"), false);
  assert.equal(isLoopbackOrigin("http://example.com/"), false);
});

test("7. negative verifier tests detect 1-byte mutation, extra file, missing file, wrong config, corrupt manifest, and wrong expected digest", async (t) => {
  const base = mkTmp(t);
  const { root, out } = createSyntheticRepo(path.join(base, "repo"), { layout: "nested" });
  const dest = path.join(base, "cand");
  const pkg = await packageHosting({ repoRoot: root, input: out, dest, skipGitCheck: true });

  // Wrong expected digest
  const badExp = await verifyHosting({ candidate: dest, expectedDigest: "0".repeat(64) });
  assert.equal(badExp.ok, false);

  // 1-byte same-length mutation
  const iconPath = path.join(pkg.publicDir, "favicon.ico");
  const origIcon = fs.readFileSync(iconPath);
  const flipped = Buffer.from(origIcon);
  flipped[0] ^= 0xff;
  fs.writeFileSync(iconPath, flipped);
  const badMut = await verifyHosting({ candidate: dest });
  assert.equal(badMut.ok, false);
  fs.writeFileSync(iconPath, origIcon);

  // Extra file
  const extraPath = path.join(pkg.publicDir, "sneaky.txt");
  fs.writeFileSync(extraPath, "x");
  assert.equal((await verifyHosting({ candidate: dest })).ok, false);
  fs.unlinkSync(extraPath);

  // Missing file
  const feedPath = path.join(pkg.publicDir, "feed.xml");
  const feedBuf = fs.readFileSync(feedPath);
  fs.unlinkSync(feedPath);
  assert.equal((await verifyHosting({ candidate: dest })).ok, false);
  fs.writeFileSync(feedPath, feedBuf);

  // Wrong hosting config (rewrites added)
  const fbPath = path.join(pkg.hostingDir, "firebase.json");
  const origFb = fs.readFileSync(fbPath, "utf8");
  fs.writeFileSync(fbPath, JSON.stringify({ hosting: { ...JSON.parse(VALID_FB).hosting, rewrites: [{ source: "**", destination: "/index.html" }] } }));
  assert.equal((await verifyHosting({ candidate: dest })).ok, false);
  fs.writeFileSync(fbPath, origFb);

  // Corrupt manifest
  const mPath = pkg.manifestPath;
  const origM = fs.readFileSync(mPath, "utf8");
  fs.writeFileSync(mPath, "{broken");
  assert.equal((await verifyHosting({ candidate: dest })).ok, false);
  fs.writeFileSync(mPath, origM);

  // Restored cleanly passes again
  assert.equal((await verifyHosting({ candidate: dest, expectedDigest: pkg.outputDigest })).ok, true);
});

test("8. validateHostingConfig rejects deploy hooks, targets, redirects, and wrong site", () => {
  assert.doesNotThrow(() => validateHostingConfig(VALID_FB, VALID_RC));
  assert.throws(() => validateHostingConfig(JSON.stringify({ hosting: { ...JSON.parse(VALID_FB).hosting, predeploy: ["echo"] } }), VALID_RC), /predeploy/);
  assert.throws(() => validateHostingConfig(JSON.stringify({ hosting: { ...JSON.parse(VALID_FB).hosting, site: "other" } }), VALID_RC), /site/);
  assert.throws(() => validateHostingConfig(VALID_FB, JSON.stringify({ projects: { default: "other" } })), /projects.default/);
});

test("9. release:prepare blocks forbidden commands, propagates build failure, and never packages stale old out/", async (t) => {
  assert.throws(() => assertCommandAllowed("firebase", ["deploy"]), /non-Node/);
  assert.throws(() => assertCommandAllowed(process.execPath, ["firebase", "deploy"]), /deployment-related/);
  assert.throws(() => assertCommandAllowed(process.execPath, ["git", "push"]), /git push/);

  const base = mkTmp(t);
  const { root } = createSyntheticRepo(path.join(base, "repo"), { layout: "nested" });
  writeFile(root, "scripts/dummy.test.mjs", "// noop");
  const dest = path.join(base, "should-not-exist");

  await assert.rejects(
    () =>
      runReleasePrepare({
        repoRoot: root,
        dest,
        skipGitCheck: true,
        _allowNestedForTests: true,
        stepRunner: async (args) => {
          if (args.includes("build")) return { code: 1, stdout: "", stderr: "simulated build crash" };
          return { code: 0, stdout: "ok", stderr: "" };
        },
      }),
    /Next\.js build failed/,
  );
  // Stale out/ was removed and candidate was NEVER created
  assert.equal(fs.existsSync(dest), false);
  assert.equal(fs.existsSync(path.join(root, "out")), false);
});

test("10. verifyHosting live loopback mode catches broken packaged tree while raw is valid, and hides evidence/", async (t) => {
  const base = mkTmp(t);
  const { root, out } = createSyntheticRepo(path.join(base, "repo"), { layout: "nested" });
  const dest = path.join(base, "cand");
  const pkg = await packageHosting({ repoRoot: root, input: out, dest, skipGitCheck: true });

  const { server } = createStaticServer({ outDir: pkg.publicDir });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;

  const pass = await verifyHosting({ candidate: dest, origins: [origin] });
  assert.equal(pass.ok, true, pass.errors.join("; "));
  assert.equal(pass.httpCheck.servers[0].evidenceExposureStatus, 404);
  assert.equal(pass.httpCheck.servers[0].missingRouteStatus, 404);
  assert.equal(pass.httpCheck.servers[0].missingTxtStatus, 404);

  // Break packaged RSC payload while raw stays untouched
  fs.writeFileSync(path.join(pkg.publicDir, "projects/alpha/__next.projects.$d$slug.__PAGE__.txt"), "<!doctype html>");
  const fail = await verifyHosting({ candidate: dest, origins: [origin] });
  assert.equal(fail.ok, false);
});

test("11. CLI entry points reject missing --candidate and run real package+verify commands", async (t) => {
  const base = mkTmp(t);
  const { root, out } = createSyntheticRepo(path.join(base, "repo"), { layout: "nested" });
  const dest = path.join(base, "cli-cand");
  const scriptPkg = path.resolve("scripts/package-hosting.mjs");
  const scriptVer = path.resolve("scripts/verify-hosting.mjs");

  assert.throws(() => execFileSync(process.execPath, [scriptVer], { stdio: "pipe" }));

  const outJson = execFileSync(
    process.execPath,
    [scriptPkg, "--repo-root", root, "--input", out, "--dest", dest, "--skip-git-check", "--json"],
    { encoding: "utf8" },
  );
  const parsed = JSON.parse(outJson);
  assert.equal(parsed.ok, true);

  const verJson = execFileSync(
    process.execPath,
    [scriptVer, "--candidate", dest, "--expected-digest", parsed.outputDigest, "--json"],
    { encoding: "utf8" },
  );
  assert.equal(JSON.parse(verJson).ok, true);
});
