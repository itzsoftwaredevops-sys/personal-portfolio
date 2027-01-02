import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { CANONICAL_ORIGIN, parseCliArgs } from "./hosting-lib.mjs";

export function verifyExport(outDir = path.resolve(process.cwd(), "out"), baseOrigin = CANONICAL_ORIGIN) {
  const OUT_DIR = path.resolve(outDir);
  const BASE = baseOrigin.replace(/\/+$/, "");

  function routeToHtml(urlStr) {
    const u = new URL(urlStr);
    if (u.pathname === "/" || u.pathname === "") return path.join(OUT_DIR, "index.html");
    const rel = u.pathname.replace(/^\/+|\/+$/g, "");
    const html = path.join(OUT_DIR, rel + ".html");
    if (fs.existsSync(html)) return html;
    const idx = path.join(OUT_DIR, rel, "index.html");
    if (fs.existsSync(idx)) return idx;
    return null;
  }

  function getIds(html) {
    const ids = new Set();
    for (const m of html.matchAll(/\sid="([^"]+)"/g)) ids.add(m[1]);
    return ids;
  }

  function checkFileExists(localPath) {
    const rel = localPath.replace(/^\/+/, "");
    return fs.existsSync(path.join(OUT_DIR, rel));
  }

  const errors = [];
  const warnings = [];

  if (!fs.existsSync(OUT_DIR)) {
    return {
      ok: false,
      outDir: OUT_DIR,
      pagesChecked: 0,
      canonicalsVerified: 0,
      errorsCount: 1,
      warningsCount: 0,
      errors: [`Export directory does not exist: ${OUT_DIR}`],
      warnings: [],
    };
  }

  // 1. Required technical files
  for (const f of [
    "robots.txt",
    "sitemap.xml",
    "feed.xml",
    "404.html",
    "google946b50a9381c0964.html",
    "googlec4f8a539da09158f.html",
    "BingSiteAuth.xml",
    "favicon.ico",
    "icon.png",
    "apple-icon.png",
    "portraits/black.webp",
    "portraits/cream.webp",
    "portraits/white.webp",
  ]) {
    if (!fs.existsSync(path.join(OUT_DIR, f))) errors.push(`Missing ${f}`);
  }
  if (fs.existsSync(path.join(OUT_DIR, "forms"))) {
    errors.push("Superseded forms directory should not exist");
  }
  if (fs.existsSync(path.join(OUT_DIR, "icon.svg"))) {
    errors.push("Superseded icon.svg should not exist");
  }

  const sitemapPath = path.join(OUT_DIR, "sitemap.xml");
  if (!fs.existsSync(sitemapPath)) {
    return {
      ok: false,
      outDir: OUT_DIR,
      pagesChecked: 0,
      canonicalsVerified: 0,
      errorsCount: errors.length,
      warningsCount: warnings.length,
      errors,
      warnings,
    };
  }

  const sitemap = fs.readFileSync(sitemapPath, "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (locs.length === 0) errors.push("sitemap.xml has 0 URLs");
  if (new Set(locs).size !== locs.length) errors.push("Duplicate URLs in sitemap.xml");

  const titles = new Map();
  const canonicals = new Set();
  const pageCount = locs.length;

  for (const loc of locs) {
    const file = routeToHtml(loc);
    if (!file) {
      errors.push(`Sitemap URL missing HTML file: ${loc}`);
      continue;
    }
    const html = fs.readFileSync(file, "utf8");
    const ids = getIds(html);

    // H1 check
    const h1Count = (html.match(/<h1[\s>]/g) || []).length;
    if (h1Count !== 1) errors.push(`${loc}: expected 1 <h1>, found ${h1Count}`);

    // Title check
    const tMatch = html.match(/<title>([^<]*)<\/title>/);
    const title = tMatch ? tMatch[1].trim() : "";
    if (!title) errors.push(`${loc}: missing <title>`);
    if ((title.match(/Abdulganiyyu Mustapha Muhammad/g) || []).length > 1) {
      errors.push(`${loc}: doubled title suffix -> "${title}"`);
    }
    if (titles.has(title)) warnings.push(`Duplicate title "${title}" on ${loc} and ${titles.get(title)}`);
    titles.set(title, loc);

    // Description check
    const dMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/);
    if (!dMatch || !dMatch[1].trim()) errors.push(`${loc}: missing meta description`);

    // Canonical check
    const cMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/);
    const expected = loc.replace(/\/$/, "") === BASE ? BASE : loc.replace(/\/$/, "");
    if (!cMatch) {
      errors.push(`${loc}: missing canonical link`);
    } else {
      const got = cMatch[1].replace(/\/$/, "");
      if (got !== expected) errors.push(`${loc}: canonical mismatch got=${got} expected=${expected}`);
      canonicals.add(got);
    }

    // OG image check
    const ogMatch = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/);
    if (!ogMatch) {
      errors.push(`${loc}: missing og:image`);
    } else {
      const ogUrl = ogMatch[1];
      if (!ogUrl.startsWith(BASE + "/")) {
        errors.push(`${loc}: og:image is not absolute on canonical origin -> ${ogUrl}`);
      } else if (!checkFileExists(ogUrl.slice(BASE.length))) {
        errors.push(`${loc}: og:image asset missing -> ${ogUrl}`);
      }
    }

    // Icon link checks
    const iconTags = [...html.matchAll(/<link[^>]+rel="(?:icon|apple-touch-icon)"[^>]*>/gi)].map((m) => m[0]);
    const iconHrefs = iconTags
      .map((tag) => (tag.match(/href="([^"]+)"/i) || [])[1] || "")
      .filter(Boolean);
    if (iconHrefs.some((h) => h.includes("icon.svg"))) {
      errors.push(`${loc}: legacy icon.svg link found -> ${iconHrefs.join(", ")}`);
    }
    for (const requiredIcon of ["/favicon.ico", "/icon.png", "/apple-icon.png"]) {
      if (!iconHrefs.some((h) => h.split("?")[0] === requiredIcon)) {
        errors.push(`${loc}: missing icon link for ${requiredIcon} (found: ${iconHrefs.join(", ")})`);
      }
    }
    for (const href of iconHrefs) {
      const clean = href.split("?")[0];
      if (clean.startsWith("/") && !checkFileExists(clean)) {
        errors.push(`${loc}: icon href missing -> ${href}`);
      }
    }

    // JSON-LD parse check
    const ldMatches = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
    if (ldMatches.length === 0) warnings.push(`${loc}: no JSON-LD scripts`);
    for (const m of ldMatches) {
      try {
        JSON.parse(m[1]);
      } catch (e) {
        errors.push(`${loc}: invalid JSON-LD (${e.message})`);
      }
    }

    // Internal href & fragment checks
    for (const hMatch of html.matchAll(/href="([^"]+)"/g)) {
      const href = hMatch[1];
      if (href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("http://") || href.startsWith("https://")) {
        if (href.includes("localhost") || href.includes("127.0.0.1")) {
          errors.push(`${loc}: leaked localhost link -> ${href}`);
        }
        continue;
      }
      if (href.startsWith("#")) {
        const frag = href.slice(1);
        if (frag && !ids.has(frag)) errors.push(`${loc}: broken fragment link #${frag}`);
        continue;
      }
      if (href.startsWith("/")) {
        const [pathWithQuery, frag] = href.split("#");
        const pOnly = pathWithQuery.split("?")[0];
        if (
          pOnly.startsWith("/_next/") ||
          pOnly === "/feed.xml" ||
          pOnly === "/sitemap.xml" ||
          pOnly === "/robots.txt" ||
          pOnly.startsWith("/icon") ||
          pOnly.startsWith("/favicon") ||
          pOnly.startsWith("/apple-icon")
        ) {
          continue;
        }
        if (/\.(webp|png|jpg|jpeg|svg|woff2|ico)$/i.test(pOnly)) {
          if (!checkFileExists(pOnly)) errors.push(`${loc}: missing static asset -> ${href}`);
          continue;
        }
        const targetFile = routeToHtml(BASE + pOnly);
        if (!targetFile) {
          errors.push(`${loc}: broken internal link -> ${href}`);
        } else if (frag) {
          const targetHtml = fs.readFileSync(targetFile, "utf8");
          if (!getIds(targetHtml).has(frag)) {
            errors.push(`${loc}: broken cross-page fragment -> ${href}`);
          }
        }
      }
    }

    // Local image src check
    for (const iMatch of html.matchAll(/<img[^>]+src="([^"]+)"/g)) {
      const src = iMatch[1];
      if (src.startsWith("/") && !src.startsWith("/_next/") && !checkFileExists(src)) {
        errors.push(`${loc}: missing local image -> ${src}`);
      }
    }
  }

  // Feed XML basic check
  const feedPath = path.join(OUT_DIR, "feed.xml");
  if (fs.existsSync(feedPath)) {
    const feed = fs.readFileSync(feedPath, "utf8");
    if (!feed.includes("<rss") || !feed.includes("<item>")) errors.push("feed.xml missing RSS structure");
  }

  return {
    ok: errors.length === 0,
    outDir: OUT_DIR,
    pagesChecked: pageCount,
    canonicalsVerified: canonicals.size,
    errorsCount: errors.length,
    warningsCount: warnings.length,
    errors,
    warnings,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = parseCliArgs(process.argv.slice(2));
  const outDir = path.resolve(
    typeof args.out === "string"
      ? args.out
      : process.env.OUT_DIR || path.join(process.cwd(), "out"),
  );
  const result = verifyExport(outDir);
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exit(1);
}
