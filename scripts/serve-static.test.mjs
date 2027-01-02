import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createStaticServer, resolveStaticFile } from "./serve-static.mjs";

function write(root, rel, content = "ok") {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
  return full;
}

function makeFixtures(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "serve-static-test-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  return base;
}

test("1. root and clean URLs resolve against injected root (no repo out/ required)", (t) => {
  const root = makeFixtures(t);
  write(root, "index.html", "<h1>home</h1>");
  write(root, "projects.html", "<h1>projects</h1>");
  write(root, "projects/mandate-ai.html", "<h1>mandate</h1>");
  write(root, "projects/orbit-trust/index.html", "<h1>orbit</h1>");

  assert.equal(resolveStaticFile("/", root), path.join(root, "index.html"));
  assert.equal(resolveStaticFile("/projects", root), path.join(root, "projects.html"));
  assert.equal(resolveStaticFile("/projects/mandate-ai", root), path.join(root, "projects", "mandate-ai.html"));
  assert.equal(resolveStaticFile("/projects/orbit-trust", root), path.join(root, "projects", "orbit-trust", "index.html"));
});

test("2. nested Windows layout resolves literally and never synthesizes missing dotted payload", (t) => {
  const root = makeFixtures(t);
  write(root, "google946b50a9381c0964.html", "google-site-verification: test");
  write(root, "sitemap.xml", "<urlset/>");
  write(root, "projects/mandate-ai/__next._tree.txt", "tree");
  write(root, "projects/mandate-ai/__next.projects/$d$slug/__PAGE__.txt", "nested-rsc");

  assert.equal(resolveStaticFile("/google946b50a9381c0964.html", root), path.join(root, "google946b50a9381c0964.html"));
  assert.equal(resolveStaticFile("/sitemap.xml", root), path.join(root, "sitemap.xml"));
  assert.equal(
    resolveStaticFile("/projects/mandate-ai/__next._tree.txt", root),
    path.join(root, "projects", "mandate-ai", "__next._tree.txt"),
  );
  assert.equal(
    resolveStaticFile("/projects/mandate-ai/__next.projects/$d$slug/__PAGE__.txt", root),
    path.join(root, "projects", "mandate-ai", "__next.projects", "$d$slug", "__PAGE__.txt"),
  );
  // MUST return null rather than synthesizing a dotted file from nested source
  assert.equal(resolveStaticFile("/projects/mandate-ai/__next.projects.$d$slug.__PAGE__.txt", root), null);
});

test("3. flat POSIX layout resolves dotted RSC payloads literally", (t) => {
  const root = makeFixtures(t);
  write(root, "projects/mandate-ai/__next.projects.$d$slug.__PAGE__.txt", "flat-rsc");
  write(root, "blog/sample/__next.blog.$d$slug.__PAGE__.txt", "blog-rsc");
  write(root, "__next.__PAGE__.txt", "root-rsc");

  assert.equal(
    resolveStaticFile("/projects/mandate-ai/__next.projects.$d$slug.__PAGE__.txt", root),
    path.join(root, "projects", "mandate-ai", "__next.projects.$d$slug.__PAGE__.txt"),
  );
  assert.equal(
    resolveStaticFile("/blog/sample/__next.blog.$d$slug.__PAGE__.txt", root),
    path.join(root, "blog", "sample", "__next.blog.$d$slug.__PAGE__.txt"),
  );
  assert.equal(resolveStaticFile("/__next.__PAGE__.txt", root), path.join(root, "__next.__PAGE__.txt"));
});

test("4. missing routes, missing .txt probes, traversal, backslash, NUL, and malformed URI return null", (t) => {
  const root = makeFixtures(t);
  write(root, "index.html", "<h1>home</h1>");

  assert.equal(resolveStaticFile("/projects/mandate-ai/__next.does-not-exist.txt", root), null);
  assert.equal(resolveStaticFile("/nonexistent-release-review-check", root), null);
  assert.equal(resolveStaticFile("/../package.json", root), null);
  assert.equal(resolveStaticFile("/%2e%2e/package.json", root), null);
  assert.equal(resolveStaticFile("/foo\\bar", root), null);
  assert.equal(resolveStaticFile("/%E0%A4%A", root), null);
  assert.equal(resolveStaticFile("/projects/mandate-ai\0.html", root), null);
});

test("5. symlink escaping root is refused", (t) => {
  const base = makeFixtures(t);
  const root = path.join(base, "out");
  fs.mkdirSync(root, { recursive: true });
  const secret = write(base, "secret.txt", "do-not-serve");
  const linkPath = path.join(root, "leak.txt");
  try {
    fs.symlinkSync(secret, linkPath, "file");
  } catch (err) {
    if (err.code === "EPERM" || err.code === "ENOTSUP") {
      t.skip(`OS denied file symlink creation without elevated privileges (${err.code})`);
      return;
    }
    throw err;
  }
  assert.equal(resolveStaticFile("/leak.txt", root), null);
});

test("6. createStaticServer serves only injected packaged root and never exposes sibling evidence/", async (t) => {
  const base = makeFixtures(t);
  const pkgOut = path.join(base, "hosting", "out");
  write(pkgOut, "index.html", "<h1>packaged-root</h1>");
  write(pkgOut, "404.html", "<h1>404</h1>");
  write(pkgOut, "projects/a/__next.projects.$d$slug.__PAGE__.txt", "0:packaged");
  write(base, "evidence/package-manifest.json", '{"secret":"evidence"}');

  const { server } = createStaticServer({ outDir: pkgOut });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const { port } = server.address();
  const origin = `http://127.0.0.1:${port}`;

  const rHome = await fetch(`${origin}/`);
  assert.equal(rHome.status, 200);
  assert.equal(await rHome.text(), "<h1>packaged-root</h1>");

  const rRsc = await fetch(`${origin}/projects/a/__next.projects.$d$slug.__PAGE__.txt`);
  assert.equal(rRsc.status, 200);
  assert.equal(await rRsc.text(), "0:packaged");

  const rEv1 = await fetch(`${origin}/evidence/package-manifest.json`);
  assert.equal(rEv1.status, 404);
  const rEv2 = await fetch(`${origin}/../../evidence/package-manifest.json`);
  assert.equal(rEv2.status, 404);
  const rMiss = await fetch(`${origin}/does-not-exist.txt`);
  assert.equal(rMiss.status, 404);
});
