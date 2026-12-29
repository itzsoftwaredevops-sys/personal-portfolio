import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { resolveStaticFile } from "./serve-static.mjs";

const OUT_DIR = path.resolve(process.cwd(), "out");

test("1. root and clean URLs resolve to exact exported HTML files", () => {
  assert.equal(resolveStaticFile("/"), path.join(OUT_DIR, "index.html"));
  assert.equal(resolveStaticFile("/projects"), path.join(OUT_DIR, "projects.html"));
  assert.equal(resolveStaticFile("/projects/mandate-ai"), path.join(OUT_DIR, "projects", "mandate-ai.html"));
  assert.equal(resolveStaticFile("/projects/orbit-trust"), path.join(OUT_DIR, "projects", "orbit-trust.html"));
});

test("2. exact literal files (verification HTML, sitemap, nested __PAGE__.txt, flat _tree.txt) resolve accurately", () => {
  assert.equal(resolveStaticFile("/google946b50a9381c0964.html"), path.join(OUT_DIR, "google946b50a9381c0964.html"));
  assert.equal(resolveStaticFile("/googlec4f8a539da09158f.html"), path.join(OUT_DIR, "googlec4f8a539da09158f.html"));
  assert.equal(resolveStaticFile("/sitemap.xml"), path.join(OUT_DIR, "sitemap.xml"));
  assert.equal(
    resolveStaticFile("/projects/mandate-ai/__next._tree.txt"),
    path.join(OUT_DIR, "projects", "mandate-ai", "__next._tree.txt"),
  );
  // Real nested Windows export path resolves literally
  assert.equal(
    resolveStaticFile("/projects/mandate-ai/__next.projects/$d$slug/__PAGE__.txt"),
    path.join(OUT_DIR, "projects", "mandate-ai", "__next.projects", "$d$slug", "__PAGE__.txt"),
  );
});

test("3. missing dotted RSC file, missing route, traversal, and malformed URI return null (true 404)", () => {
  // Must NOT mask missing POSIX dotted prefetch path with a 200 HTML page
  assert.equal(resolveStaticFile("/projects/mandate-ai/__next.does-not-exist.txt"), null);
  assert.equal(resolveStaticFile("/nonexistent-release-review-check"), null);
  assert.equal(resolveStaticFile("/../package.json"), null);
  assert.equal(resolveStaticFile("/%2e%2e/package.json"), null);
  assert.equal(resolveStaticFile("/%E0%A4%A"), null);
  assert.equal(resolveStaticFile("/projects/mandate-ai\0.html"), null);
});
