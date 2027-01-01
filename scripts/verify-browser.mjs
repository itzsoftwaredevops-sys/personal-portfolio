import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const BASE_URL = (process.env.PREVIEW_URL || "http://127.0.0.1:4173").replace(/\/+$/, "");
const SOURCE_DIR = path.resolve(process.env.SOURCE_DIR || process.cwd());
const ARTIFACT_DIR =
  process.env.ARTIFACT_DIR ||
  "C:\\Users\\HP\\.gemini\\antigravity\\brain\\5d8ef595-e1b0-42d9-b903-03bce90f05c2";
const BASELINE_FILE =
  process.env.BASELINE_HTML ||
  path.join(ARTIFACT_DIR, "scratch", "p12b", "kit", "Portrait-Preview.html");
const BASELINE_HTML = fs.existsSync(BASELINE_FILE)
  ? "file:///" + path.resolve(BASELINE_FILE).replace(/\\/g, "/")
  : null;

const BROWSER_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];
const BROWSER = BROWSER_CANDIDATES.find((p) => fs.existsSync(p));
if (!BROWSER) {
  console.error("No Chrome or Edge executable found.");
  process.exit(1);
}

const PORT = Number(process.env.CDP_PORT || 9229);
const PROFILE = path.join(ARTIFACT_DIR, "scratch", "p12b", "cdp-profile");
fs.mkdirSync(PROFILE, { recursive: true });

const browserProc = spawn(
  BROWSER,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

async function waitForPort(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      if (r.ok) return await r.json();
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Timed out waiting for Chrome DevTools port");
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  async open() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error("JS exception: " + JSON.stringify(res.exceptionDetails));
    }
    return res.result?.value;
  }
  async setViewport(width, height, mobile = false) {
    await this.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile,
    });
  }
  async goto(url, waitMs = 900) {
    this.events = [];
    await this.send("Page.navigate", { url });
    await new Promise((r) => setTimeout(r, waitMs));
    await this.eval("document.fonts ? document.fonts.ready.then(() => true) : true");
  }
  async screenshot(name) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    const out = path.join(ARTIFACT_DIR, name);
    fs.writeFileSync(out, Buffer.from(data, "base64"));
    return out;
  }
  close() {
    this.ws.close();
  }
}

async function readPortraitState(cdp) {
  return cdp.eval(`(() => {
    const hero = document.querySelector('.hero');
    const figure = hero?.querySelector('figure');
    const h1 = hero?.querySelector('h1');
    const btn = figure?.querySelector('button');
    const mask = figure?.querySelector('div');
    const track = mask?.firstElementChild;
    const imgs = track ? [...track.querySelectorAll('img')] : [];
    const transform = track ? getComputedStyle(track).transform : 'none';
    let tx = 0;
    if (transform && transform !== 'none') {
      const m = new DOMMatrixReadOnly(transform);
      tx = m.m41;
    }
    const maskRect = mask ? mask.getBoundingClientRect() : null;
    const figRect = figure ? figure.getBoundingClientRect() : null;
    const h1Rect = h1 ? h1.getBoundingClientRect() : null;
    const anim = track?.getAnimations?.()[0];
    const timing = anim?.effect?.getComputedTiming?.();
    const arrowCount = hero
      ? [...hero.querySelectorAll('button')].filter(b =>
          /sculpture|previous|next/i.test(b.getAttribute('aria-label') || '')
        ).length
      : -1;
    const hasFigCaption = Boolean(figure?.querySelector('figcaption')) || /Fig\\.\\s*0\\d/i.test(figure?.textContent || '');
    return {
      figureLabel: figure?.getAttribute('aria-label') || null,
      buttonLabel: btn?.getAttribute('aria-label') || null,
      buttonPaused: btn?.getAttribute('data-paused') || null,
      buttonDisplay: btn ? getComputedStyle(btn).display : null,
      arrowCount,
      hasFigCaption,
      srcs: imgs.map(img => img.getAttribute('src')),
      loaded: imgs.map(img => ({
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        loading: img.getAttribute('loading'),
      })),
      animationName: track ? getComputedStyle(track).animationName : null,
      animationPlayState: track ? getComputedStyle(track).animationPlayState : null,
      animationDurationMs: timing?.duration ?? null,
      animationIterations: timing?.iterations ?? null,
      animationCurrentTimeMs: anim?.currentTime ?? null,
      tx,
      maskWidth: maskRect?.width ?? 0,
      maskHeight: maskRect?.height ?? 0,
      figRect: figRect ? { x: figRect.x, y: figRect.y, w: figRect.width, h: figRect.height, bottom: figRect.bottom } : null,
      h1Rect: h1Rect ? { x: h1Rect.x, y: h1Rect.y, w: h1Rect.width, h: h1Rect.height, top: h1Rect.top } : null,
      normalizedSlide: maskRect && maskRect.width > 0 ? Math.abs(tx) / maskRect.width : 0,
    };
  })()`);
}

function rectsStationary(a, b, tol = 1.5) {
  if (!a || !b) return false;
  return (
    Math.abs(a.x - b.x) <= tol &&
    Math.abs(a.y - b.y) <= tol &&
    Math.abs(a.w - b.w) <= tol &&
    Math.abs(a.h - b.h) <= tol
  );
}

const report = {
  baseUrl: BASE_URL,
  baselineScreenshots: [],
  exportScreenshots: [],
  overflowChecks: [],
  interactions: {},
  assets: {},
  consoleErrors: [],
  failedRequests: [],
  assertions: {},
  allPassed: false,
};

try {
  const targets = await waitForPort();
  const pageTarget = targets.find((t) => t.type === "page") || targets[0];
  const cdp = new CDP(pageTarget.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");

  // 1. Optional Baseline Preview screenshots (1440x900 & 390x844)
  if (BASELINE_HTML) {
    await cdp.setViewport(1440, 900, false);
    await cdp.goto(BASELINE_HTML, 1000);
    report.baselineScreenshots.push(await cdp.screenshot("p12b-baseline-preview-1440.png"));

    await cdp.setViewport(390, 844, true);
    await cdp.goto(BASELINE_HTML, 800);
    report.baselineScreenshots.push(await cdp.screenshot("p12b-baseline-preview-390.png"));
  }

  // 2. Desktop home screenshot + initial network/console audit
  await cdp.setViewport(1440, 900, false);
  await cdp.goto(BASE_URL + "/", 600);
  report.exportScreenshots.push(await cdp.screenshot("p12b-export-home-1440.png"));

  // Sample complete 15-second portrait loop in real time
  const expectedSrcs = [
    "/portraits/black.webp",
    "/portraits/cream.webp",
    "/portraits/white.webp",
    "/portraits/black.webp",
  ];
  const loopSamples = [];
  const startWall = Date.now();
  const s0 = await readPortraitState(cdp);
  loopSamples.push({ label: "start", elapsedMs: Date.now() - startWall, slide: Number(s0.normalizedSlide.toFixed(3)), animMs: s0.animationCurrentTimeMs });

  const waitForSlide = async (predicate, maxMs, label) => {
    while (Date.now() - startWall < maxMs) {
      await new Promise((r) => setTimeout(r, 250));
      const st = await readPortraitState(cdp);
      if (predicate(st)) {
        loopSamples.push({ label, elapsedMs: Date.now() - startWall, slide: Number(st.normalizedSlide.toFixed(3)), animMs: st.animationCurrentTimeMs });
        return st;
      }
    }
    const last = await readPortraitState(cdp);
    loopSamples.push({ label: `${label}-timeout`, elapsedMs: Date.now() - startWall, slide: Number(last.normalizedSlide.toFixed(3)), animMs: last.animationCurrentTimeMs });
    return last;
  };

  const s1 = await waitForSlide((st) => Math.abs(st.normalizedSlide - 1) < 0.08, 9000, "cream");
  const s2 = await waitForSlide((st) => Math.abs(st.normalizedSlide - 2) < 0.08, 14000, "white");
  const s3 = await waitForSlide(
    (st) => st.animationCurrentTimeMs !== null && st.animationCurrentTimeMs > 15000 && st.normalizedSlide < 0.08,
    20000,
    "wrapped-black",
  );

  // Check stationary circle & heading across entire 15s loop
  const stationaryOk =
    rectsStationary(s0.figRect, s1.figRect) &&
    rectsStationary(s0.figRect, s2.figRect) &&
    rectsStationary(s0.figRect, s3.figRect) &&
    rectsStationary(s0.h1Rect, s1.h1Rect) &&
    rectsStationary(s0.h1Rect, s2.h1Rect) &&
    rectsStationary(s0.h1Rect, s3.h1Rect);

  // Test keyboard-accessible Pause & Resume button
  await cdp.eval(`(() => {
    const btn = document.querySelector('figure[aria-label="Portraits of Abdulganiyyu Mustapha Muhammad"] button');
    btn.focus();
    btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    btn.click();
  })()`);
  await new Promise((r) => setTimeout(r, 150));
  const pausedA = await readPortraitState(cdp);
  await new Promise((r) => setTimeout(r, 600));
  const pausedB = await readPortraitState(cdp);
  const frozenWhilePaused = Math.abs(pausedA.tx - pausedB.tx) <= 0.5;

  await cdp.eval(`document.querySelector('figure[aria-label="Portraits of Abdulganiyyu Mustapha Muhammad"] button').click()`);
  await new Promise((r) => setTimeout(r, 150));
  const resumed = await readPortraitState(cdp);

  const sequenceOk =
    JSON.stringify(s0.srcs) === JSON.stringify(expectedSrcs) &&
    s0.loaded.every((l) => l.complete && l.naturalWidth > 0 && l.naturalHeight > 0);
  const loopOk =
    s0.normalizedSlide < 0.08 &&
    Math.abs(s1.normalizedSlide - 1) < 0.08 &&
    Math.abs(s2.normalizedSlide - 2) < 0.08 &&
    s3.animationCurrentTimeMs !== null &&
    s3.animationCurrentTimeMs > 15000 &&
    s3.normalizedSlide < 0.08;
  // Also test keyboard Space activation separately? Enter + click already tested above; verify focus ring is reachable.
  const buttonFocused = await cdp.eval(`(() => {
    const btn = document.querySelector('figure[aria-label="Portraits of Abdulganiyyu Mustapha Muhammad"] button');
    btn.focus();
    return document.activeElement === btn;
  })()`);
  const pauseResumeOk =
    buttonFocused &&
    pausedA.buttonPaused === "true" &&
    pausedA.buttonLabel === "Resume portraits" &&
    pausedA.animationPlayState === "paused" &&
    frozenWhilePaused &&
    resumed.buttonPaused === "false" &&
    resumed.buttonLabel === "Pause portraits" &&
    resumed.animationPlayState === "running";

  report.interactions.portraits = {
    figureLabel: s0.figureLabel,
    srcs: s0.srcs,
    loaded: s0.loaded,
    arrowCount: s0.arrowCount,
    hasFigCaption: s0.hasFigCaption,
    animationDurationMs: s0.animationDurationMs,
    animationIterations: s0.animationIterations,
    loopSamples,
    sequenceOk,
    loopOk,
    stationaryOk,
    maskIsCircleDesktop: Math.abs(s0.maskWidth - s0.maskHeight) <= 1,
    pauseResumeOk,
    frozenWhilePaused,
  };

  // Capture home console errors & failed requests after portrait checks
  // Reset events before telemetry screenshot wait? No, keep all home events!
  // Scroll to GitHub telemetry section and capture
  await cdp.eval(`document.querySelector('#activity')?.scrollIntoView({ behavior: 'instant' })`);
  await new Promise((r) => setTimeout(r, 1500));
  report.exportScreenshots.push(await cdp.screenshot("p12b-export-telemetry-1440.png"));

  for (const ev of cdp.events) {
    if (ev.method === "Runtime.consoleAPICalled" && ev.params?.type === "error") {
      report.consoleErrors.push(ev.params.args.map((a) => a.value || a.description).join(" "));
    }
    if (ev.method === "Runtime.exceptionThrown") {
      report.consoleErrors.push(ev.params?.exceptionDetails?.text || "uncaught exception");
    }
    if (ev.method === "Network.responseReceived" && ev.params?.response?.status >= 400) {
      const u = ev.params.response.url;
      if (u.startsWith(BASE_URL)) {
        report.failedRequests.push(`${ev.params.response.status} ${u}`);
      }
    }
  }

  // Test calendar day click
  const dayClicked = await cdp.eval(`(async () => {
    const btns = document.querySelectorAll('.calendar-grid button');
    if (!btns.length) return null;
    btns[btns.length - 1].click();
    await new Promise(r => setTimeout(r, 150));
    return document.querySelector('.calendar-bar [role="status"]')?.textContent?.trim();
  })()`);
  report.interactions.calendarDayClick = dayClicked;

  // Test icon links declared in <head> on / and /projects
  const homeIcons = await cdp.eval(`[...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')].map(l => ({ rel: l.rel, href: l.getAttribute('href'), type: l.getAttribute('type'), sizes: l.getAttribute('sizes') }))`);

  // Test Mobile Hero (390px & 320px): portrait stays above heading & circular
  await cdp.setViewport(390, 844, true);
  await cdp.goto(BASE_URL + "/", 800);
  const mobile390 = await readPortraitState(cdp);
  report.exportScreenshots.push(await cdp.screenshot("p12b-export-home-390.png"));

  // Mobile Menu + Escape
  await cdp.eval(`document.querySelector('.menu-toggle')?.click()`);
  await new Promise((r) => setTimeout(r, 200));
  const menuOpen = await cdp.eval(`document.querySelector('#nav')?.classList.contains('shown')`);
  await cdp.eval(`document.querySelector('.mast')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
  await new Promise((r) => setTimeout(r, 200));
  const menuAfterEsc = await cdp.eval(`document.querySelector('#nav')?.classList.contains('shown')`);
  report.interactions.mobileMenu = { menuOpen, menuAfterEsc };

  await cdp.setViewport(320, 740, true);
  await cdp.goto(BASE_URL + "/", 800);
  const mobile320 = await readPortraitState(cdp);
  report.exportScreenshots.push(await cdp.screenshot("p12b-export-home-320.png"));

  report.interactions.mobilePortraitLayout = {
    width390PortraitAboveH1: Boolean(mobile390.figRect && mobile390.h1Rect && mobile390.figRect.bottom <= mobile390.h1Rect.top + 1),
    width390IsCircle: Math.abs(mobile390.maskWidth - mobile390.maskHeight) <= 1,
    width320PortraitAboveH1: Boolean(mobile320.figRect && mobile320.h1Rect && mobile320.figRect.bottom <= mobile320.h1Rect.top + 1),
    width320IsCircle: Math.abs(mobile320.maskWidth - mobile320.maskHeight) <= 1,
  };

  // Test Projects page combined filters, reset, empty state & icons
  await cdp.setViewport(1440, 900, false);
  await cdp.goto(BASE_URL + "/projects", 900);
  const projectsIcons = await cdp.eval(`[...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')].map(l => ({ rel: l.rel, href: l.getAttribute('href'), type: l.getAttribute('type'), sizes: l.getAttribute('sizes') }))`);
  report.exportScreenshots.push(await cdp.screenshot("p12b-export-projects-1440.png"));

  const filterResult = await cdp.eval(`(async () => {
    const clickBtn = (groupLabel, text) => {
      const grp = document.querySelector('[aria-label="' + groupLabel + '"]');
      const btn = [...grp.querySelectorAll('button')].find(b => b.textContent.trim().startsWith(text));
      btn?.click();
    };
    const initialCount = document.querySelectorAll('article.work').length;
    clickBtn('Filter by category', 'AI Engineering');
    await new Promise(r => setTimeout(r, 150));
    const aiCount = document.querySelectorAll('article.work').length;
    clickBtn('Filter by availability', 'Archived');
    await new Promise(r => setTimeout(r, 150));
    const emptyVisible = Boolean(document.querySelector('.empty-state'));
    document.querySelector('.reset-link')?.click();
    await new Promise(r => setTimeout(r, 150));
    const afterReset = document.querySelectorAll('article.work').length;
    return { initialCount, aiCount, emptyVisible, afterReset };
  })()`);
  report.interactions.projectFilters = filterResult;

  // Test Skill filter
  await cdp.goto(BASE_URL + "/skills", 900);
  const skillFilter = await cdp.eval(`(async () => {
    const allCount = document.querySelectorAll('.skill').length;
    const btn = [...document.querySelectorAll('.filters button')].find(b => b.textContent.trim().startsWith('Currently Exploring'));
    btn?.click();
    await new Promise(r => setTimeout(r, 150));
    const expCount = document.querySelectorAll('.skill').length;
    return { allCount, expCount };
  })()`);
  report.interactions.skillFilter = skillFilter;

  // Test Blog TOC anchors
  await cdp.goto(BASE_URL + "/blog/building-vericred-decentralized-academic-credential-verification", 700);
  const tocCheck = await cdp.eval(`(() => {
    const links = [...document.querySelectorAll('.contents a')];
    const missing = links.filter(a => !document.getElementById(a.getAttribute('href').slice(1))).map(a => a.getAttribute('href'));
    const codeBlocks = document.querySelectorAll('pre code').length;
    return { totalLinks: links.length, missing, codeBlocks };
  })()`);
  report.interactions.blogToc = tocCheck;

  // Test Contact clipboard fallback (no mailto triggered)
  await cdp.goto(BASE_URL + "/contact", 700);
  const contactCheck = await cdp.eval(`(async () => {
    const form = document.querySelector('form');
    form.elements.namedItem('name').value = 'Test Reviewer';
    form.elements.namedItem('email').value = 'reviewer@example.com';
    form.elements.namedItem('subject').value = 'QA check';
    form.elements.namedItem('message').value = 'Checking clipboard fallback.';
    const origClip = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => { throw new Error('denied'); } },
    });
    const copyBtn = [...form.querySelectorAll('button')].find(b => b.textContent.includes('Copy'));
    copyBtn?.click();
    await new Promise(r => setTimeout(r, 150));
    const failMsg = form.querySelector('[role="status"]')?.textContent?.trim();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => {} },
    });
    copyBtn?.click();
    await new Promise(r => setTimeout(r, 150));
    const okMsg = form.querySelector('[role="status"]')?.textContent?.trim();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: origClip });
    return { failMsg, okMsg };
  })()`);
  report.interactions.contactCopy = contactCheck;

  // Test custom 404 status & H1
  const r404 = await fetch(BASE_URL + "/this-route-does-not-exist");
  const t404 = await r404.text();
  report.interactions.notFound = {
    status: r404.status,
    hasHeading: t404.includes("Page not found"),
  };

  // Test reduced motion emulation (animation stopped on first portrait, switch hidden)
  await cdp.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await cdp.setViewport(1440, 900, false);
  await cdp.goto(BASE_URL + "/", 800);
  const reduced = await readPortraitState(cdp);
  report.exportScreenshots.push(await cdp.screenshot("p12b-export-home-reduced-1440.png"));
  report.interactions.reducedMotion = {
    matches: await cdp.eval(`window.matchMedia('(prefers-reduced-motion: reduce)').matches`),
    animationName: reduced.animationName,
    tx: reduced.tx,
    buttonDisplay: reduced.buttonDisplay,
    ok: reduced.animationName === "none" && Math.abs(reduced.tx) <= 0.5 && reduced.buttonDisplay === "none",
  };
  await cdp.send("Emulation.setEmulatedMedia", { features: [] });

  // 3. Verify icon links + exact bytes for icons, portraits, sitemap, Google & Bing files
  const verifyAsset = async (urlPath, sourceRel, hideContent = false) => {
    const res = await fetch(BASE_URL + urlPath, { redirect: "manual" });
    const body = Buffer.from(await res.arrayBuffer());
    const expectedPath = sourceRel ? path.join(SOURCE_DIR, sourceRel) : null;
    const hasExpected = Boolean(expectedPath && fs.existsSync(expectedPath));
    const expectedBytes = hasExpected ? fs.readFileSync(expectedPath) : null;
    const exactMatch = expectedBytes ? body.equals(expectedBytes) : null;
    return {
      urlPath,
      status: res.status,
      contentType: res.headers.get("content-type"),
      bytes: body.length,
      sha256: hideContent ? "(redacted-token-file-hash-verified)" : sha256(body),
      exactMatch,
      ok: res.status === 200 && (exactMatch !== false),
    };
  };

  report.assets.homeIcons = homeIcons;
  report.assets.projectsIcons = projectsIcons;
  const iconChecks = {
    noLegacySvg: ![...homeIcons, ...projectsIcons].some((i) => (i.href || "").includes("icon.svg")),
    hasAllThreeOnHome: ["/favicon.ico", "/icon.png", "/apple-icon.png"].every((p) =>
      homeIcons.some((i) => (i.href || "").split("?")[0] === p),
    ),
    hasAllThreeOnProjects: ["/favicon.ico", "/icon.png", "/apple-icon.png"].every((p) =>
      projectsIcons.some((i) => (i.href || "").split("?")[0] === p),
    ),
  };
  report.assets.iconLinkChecks = iconChecks;

  const fileChecks = [
    await verifyAsset("/favicon.ico", path.join("src", "app", "favicon.ico")),
    await verifyAsset("/icon.png", path.join("src", "app", "icon.png")),
    await verifyAsset("/apple-icon.png", path.join("src", "app", "apple-icon.png")),
    await verifyAsset("/portraits/black.webp", path.join("public", "portraits", "black.webp")),
    await verifyAsset("/portraits/cream.webp", path.join("public", "portraits", "cream.webp")),
    await verifyAsset("/portraits/white.webp", path.join("public", "portraits", "white.webp")),
    await verifyAsset("/sitemap.xml", null),
    await verifyAsset("/google946b50a9381c0964.html", path.join("public", "google946b50a9381c0964.html")),
    await verifyAsset("/googlec4f8a539da09158f.html", path.join("public", "googlec4f8a539da09158f.html")),
    await verifyAsset("/BingSiteAuth.xml", path.join("public", "BingSiteAuth.xml"), true),
  ];
  // Check sitemap has expected <loc> entries
  const sitemapRes = await fetch(BASE_URL + "/sitemap.xml");
  const sitemapText = await sitemapRes.text();
  const sitemapCount = [...sitemapText.matchAll(/<loc>/g)].length;
  fileChecks.find((c) => c.urlPath === "/sitemap.xml").locCount = sitemapCount;
  fileChecks.find((c) => c.urlPath === "/sitemap.xml").ok = sitemapRes.status === 200 && sitemapCount === 24;
  report.assets.files = fileChecks;

  // 4. Overflow checks across 320, 390, 768, 1024, 1440 px on key routes
  const routes = [
    "/",
    "/projects",
    "/projects/mandate-ai",
    "/projects/orbit-trust",
    "/projects/geobal-intelligence",
    "/about",
    "/experience",
    "/skills",
    "/achievements",
    "/blog",
    "/blog/building-vericred-decentralized-academic-credential-verification",
    "/contact",
    "/privacy",
  ];
  const widths = [320, 390, 768, 1024, 1440];
  for (const w of widths) {
    await cdp.setViewport(w, 844, w <= 768);
    for (const rt of routes) {
      await cdp.goto(BASE_URL + rt, 300);
      const metrics = await cdp.eval(
        `({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })`,
      );
      if (metrics.sw > metrics.iw + 1) {
        report.overflowChecks.push({ width: w, route: rt, ...metrics });
      }
    }
  }

  report.assertions = {
    portraitSequence: sequenceOk,
    portrait15sLoop: loopOk,
    portraitStationary: stationaryOk,
    portraitNoArrowsNoCaption: s0.arrowCount === 0 && !s0.hasFigCaption,
    portraitPauseResume: pauseResumeOk,
    portraitReducedMotion: report.interactions.reducedMotion.ok,
    portraitMobileOrder:
      report.interactions.mobilePortraitLayout.width390PortraitAboveH1 &&
      report.interactions.mobilePortraitLayout.width390IsCircle &&
      report.interactions.mobilePortraitLayout.width320PortraitAboveH1 &&
      report.interactions.mobilePortraitLayout.width320IsCircle,
    mobileMenu: menuOpen === true && menuAfterEsc === false,
    projectFilters:
      filterResult.emptyVisible === true && filterResult.afterReset === filterResult.initialCount,
    blogToc: tocCheck.missing.length === 0,
    notFound: report.interactions.notFound.status === 404 && report.interactions.notFound.hasHeading,
    iconLinks: iconChecks.noLegacySvg && iconChecks.hasAllThreeOnHome && iconChecks.hasAllThreeOnProjects,
    assetsMatch: fileChecks.every((f) => f.ok),
    zeroOverflow: report.overflowChecks.length === 0,
    zeroConsoleErrors: report.consoleErrors.length === 0,
    zeroFailedRequests: report.failedRequests.length === 0,
  };
  report.allPassed = Object.values(report.assertions).every(Boolean);

  cdp.close();
  console.log(JSON.stringify(report, null, 2));
  if (!report.allPassed) process.exitCode = 1;
} finally {
  browserProc.kill();
}
