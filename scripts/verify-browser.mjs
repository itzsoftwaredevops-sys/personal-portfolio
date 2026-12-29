import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const BASE_URL = process.env.PREVIEW_URL || "http://127.0.0.1:4173";
const ARTIFACT_DIR =
  "C:\\Users\\HP\\.gemini\\antigravity\\brain\\5d8ef595-e1b0-42d9-b903-03bce90f05c2";
const PREVIEW_HTML =
  "file:///" +
  path
    .join(ARTIFACT_DIR, "scratch", "kit", "Portfolio-Preview.html")
    .replace(/\\/g, "/");

const BROWSER_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];
const BROWSER = BROWSER_CANDIDATES.find((p) => fs.existsSync(p));
if (!BROWSER) {
  console.error("No Chrome or Edge executable found.");
  process.exit(1);
}

const PORT = 9229;
const PROFILE = path.join(ARTIFACT_DIR, "scratch", "cdp-profile");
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

const report = {
  baselineScreenshots: [],
  exportScreenshots: [],
  overflowChecks: [],
  interactions: {},
  consoleErrors: [],
  failedRequests: [],
};

try {
  const targets = await waitForPort();
  const pageTarget = targets.find((t) => t.type === "page") || targets[0];
  const cdp = new CDP(pageTarget.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Network.enable");

  // 1. Baseline Preview screenshots (1440x900 & 390x844)
  await cdp.setViewport(1440, 900, false);
  await cdp.goto(PREVIEW_HTML, 1000);
  report.baselineScreenshots.push(await cdp.screenshot("qa-baseline-preview-1440.png"));

  await cdp.setViewport(390, 844, true);
  await cdp.goto(PREVIEW_HTML, 800);
  report.baselineScreenshots.push(await cdp.screenshot("qa-baseline-preview-390.png"));

  // 2. New Next.js export screenshots (1440x900 & 390x844)
  await cdp.setViewport(1440, 900, false);
  await cdp.goto(BASE_URL + "/", 1200);
  report.exportScreenshots.push(await cdp.screenshot("qa-export-home-1440.png"));

  // Scroll to GitHub telemetry section and capture
  await cdp.eval(`document.querySelector('#activity')?.scrollIntoView({ behavior: 'instant' })`);
  await new Promise((r) => setTimeout(r, 1500));
  report.exportScreenshots.push(await cdp.screenshot("qa-export-telemetry-1440.png"));

  // Check console errors / hydration warnings on home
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

  // Test Hero Sculpture controls (lazy loading of 1.webp/2.webp)
  await cdp.eval(`window.scrollTo(0, 0)`);
  const beforeFig = await cdp.eval(`document.querySelector('.forms figcaption')?.textContent?.trim()`);
  await cdp.eval(`document.querySelector('button[aria-label="Next sculpture"]')?.click()`);
  await new Promise((r) => setTimeout(r, 300));
  const afterFig = await cdp.eval(`document.querySelector('.forms figcaption')?.textContent?.trim()`);
  const imgLoading = await cdp.eval(`document.querySelector('.forms img')?.getAttribute('loading')`);
  report.interactions.sculpture = { beforeFig, afterFig, secondImgLoading: imgLoading };

  // Test calendar day click
  await cdp.eval(`document.querySelector('#activity')?.scrollIntoView({ behavior: 'instant' })`);
  const dayClicked = await cdp.eval(`(async () => {
    const btns = document.querySelectorAll('.calendar-grid button');
    if (!btns.length) return null;
    btns[btns.length - 1].click();
    await new Promise(r => setTimeout(r, 150));
    return document.querySelector('.calendar-bar [role="status"]')?.textContent?.trim();
  })()`);
  report.interactions.calendarDayClick = dayClicked;

  // Test Mobile Hero + Mobile Menu + Escape
  await cdp.setViewport(390, 844, true);
  await cdp.goto(BASE_URL + "/", 1000);
  report.exportScreenshots.push(await cdp.screenshot("qa-export-home-390.png"));

  await cdp.eval(`document.querySelector('.menu-toggle')?.click()`);
  await new Promise((r) => setTimeout(r, 200));
  const menuOpen = await cdp.eval(`document.querySelector('#nav')?.classList.contains('shown')`);
  await cdp.eval(`document.querySelector('.mast')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
  await new Promise((r) => setTimeout(r, 200));
  const menuAfterEsc = await cdp.eval(`document.querySelector('#nav')?.classList.contains('shown')`);
  report.interactions.mobileMenu = { menuOpen, menuAfterEsc };

  // Test Projects page combined filters, reset, empty state & screenshot
  await cdp.setViewport(1440, 900, false);
  await cdp.goto(BASE_URL + "/projects", 900);
  report.exportScreenshots.push(await cdp.screenshot("qa-export-projects-1440.png"));
  await cdp.eval(`document.querySelector('article[data-category="Blockchain / Web3"] .cover.orbit-trust')?.closest('article')?.scrollIntoView({ behavior: 'instant' })`);
  await new Promise((r) => setTimeout(r, 300));
  report.exportScreenshots.push(await cdp.screenshot("qa-export-projects-orbit-1440.png"));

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

  // Test reduced motion emulation
  await cdp.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await cdp.goto(BASE_URL + "/", 600);
  report.interactions.reducedMotionMatches = await cdp.eval(
    `window.matchMedia('(prefers-reduced-motion: reduce)').matches`,
  );
  await cdp.send("Emulation.setEmulatedMedia", { features: [] });

  // 3. Overflow checks across 320, 390, 768, 1024, 1440 px on key routes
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

  cdp.close();
  console.log(JSON.stringify(report, null, 2));
} finally {
  browserProc.kill();
}
