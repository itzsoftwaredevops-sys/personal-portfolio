import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";
import { isLoopbackOrigin, parseCliArgs } from "./hosting-lib.mjs";

const DEFAULT_BROWSERS = {
  win32: [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ],
  darwin: [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  ],
  linux: [
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/microsoft-edge",
  ],
};

function findBrowser(explicitPath) {
  if (explicitPath) {
    if (!fs.existsSync(explicitPath)) throw new Error(`Specified browser not found: ${explicitPath}`);
    return explicitPath;
  }
  const list = DEFAULT_BROWSERS[process.platform] || [];
  const found = list.find((p) => fs.existsSync(p));
  if (!found) throw new Error("No Chrome/Chromium/Edge executable found. Pass --browser <path>.");
  return found;
}

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (cond, msg) => {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
};

async function waitForDevTools(port, timeoutMs = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (r.ok) return await r.json();
    } catch {}
    await sleep(250);
  }
  throw new Error(`Timed out waiting for Chrome DevTools on port ${port}`);
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }
  async connect() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
    this.ws.addEventListener("message", (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        const list = this.listeners.get(msg.method);
        if (list) for (const fn of list) fn(msg.params);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }
  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`JS error: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`);
    }
    return res.result?.value;
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

export async function runBrowserQa(options = {}) {
  const baseUrl = (options.url || process.env.PREVIEW_URL || "http://127.0.0.1:4173").replace(/\/+$/, "");
  if (!isLoopbackOrigin(baseUrl + "/")) {
    throw new Error(`verify-browser.mjs requires a loopback http:// origin, got: ${baseUrl}`);
  }
  const outDir = options.out ? path.resolve(options.out) : null;
  const screenshotsDir = options.screenshotsDir ? path.resolve(options.screenshotsDir) : null;
  const reportPath = options.report ? path.resolve(options.report) : null;
  const blockExternal = Boolean(options.blockExternal);
  const cdpPort = Number(options.cdpPort || process.env.CDP_PORT || 9229);
  const browserExe = findBrowser(options.browser || process.env.CHROME_PATH);

  if (screenshotsDir) fs.mkdirSync(screenshotsDir, { recursive: true });
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "portfolio-browser-qa-"));

  const browserProc = spawn(
    browserExe,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--no-first-run",
      "--no-default-browser-check",
      "--window-size=1440,900",
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${profileDir}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  const report = {
    origin: baseUrl,
    browser: browserExe,
    blockExternal,
    navbarLogo: {},
    breakpoints: {},
    iconVerified: null,
    dynamicRscRequests: [],
    keyboardNavHome: null,
    mobileMenu: null,
    carousel: {
      initial: null,
      pointerCycles: [],
      keyboardCycles: [],
      fullLoop: null,
      reducedMotion: null,
    },
    projectsFilter: null,
    overflow: {},
    screenshots: {},
    consoleErrors: [],
    pageErrors: [],
    sameOriginFailures: [],
    intentionallyBlockedExternal: [],
    otherExternalIssues: [],
    ok: false,
  };

  let cdp;
  try {
    const targets = await waitForDevTools(cdpPort);
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];
    cdp = new CDP(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });

    if (blockExternal) {
      await cdp.send("Network.setBlockedURLs", {
        urls: [
          "https://api.github.com/*",
          "https://github-contributions-api.jogruber.de/*",
          "https://*.github.com/*",
          "https://*.githubusercontent.com/*",
        ],
      });
    }

    const reqUrls = new Map();
    const iconResponses = [];
    let currentLabel = "init";

    cdp.on("Runtime.consoleAPICalled", (p) => {
      if (p.type === "error") {
        const text = p.args.map((a) => a.value ?? a.description).join(" ");
        if (blockExternal && /Failed to fetch|ERR_BLOCKED_BY_CLIENT/i.test(text)) {
          report.intentionallyBlockedExternal.push({ page: currentLabel, text });
        } else {
          report.consoleErrors.push({ page: currentLabel, text });
        }
      }
    });
    cdp.on("Runtime.exceptionThrown", (p) => {
      report.pageErrors.push({ page: currentLabel, text: p.exceptionDetails?.exception?.description || p.exceptionDetails?.text });
    });
    cdp.on("Network.requestWillBeSent", (p) => {
      reqUrls.set(p.requestId, p.request.url);
    });
    cdp.on("Network.responseReceived", (p) => {
      const url = p.response.url;
      if (url.startsWith(baseUrl)) {
        if (p.response.status >= 400) {
          report.sameOriginFailures.push({ page: currentLabel, url, status: p.response.status });
        }
        if (url === `${baseUrl}/icon.png`) {
          iconResponses.push({ page: currentLabel, requestId: p.requestId, status: p.response.status, type: p.type });
        }
        if (url.includes("__next.") && url.includes("__PAGE__.txt")) {
          report.dynamicRscRequests.push({ page: currentLabel, url, status: p.response.status });
        }
      } else if (url.startsWith("http") && p.response.status >= 400) {
        report.otherExternalIssues.push({ page: currentLabel, url, status: p.response.status });
      }
    });
    cdp.on("Network.loadingFailed", (p) => {
      const url = reqUrls.get(p.requestId) || "";
      if (p.canceled && !p.blockedReason) return;
      if (url.startsWith(baseUrl)) {
        report.sameOriginFailures.push({ page: currentLabel, url, error: p.errorText });
      } else if (blockExternal && p.blockedReason) {
        report.intentionallyBlockedExternal.push({ page: currentLabel, url, blockedReason: p.blockedReason });
      } else if (url.startsWith("http")) {
        report.otherExternalIssues.push({ page: currentLabel, url, error: p.errorText });
      }
    });

    async function setViewport(width, height, mobile = false) {
      await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
      await sleep(150);
    }

    async function goto(urlPath, label) {
      currentLabel = label;
      const loaded = new Promise((resolve) => {
        cdp.listeners.set("Page.loadEventFired", [() => resolve()]);
      });
      await cdp.send("Page.navigate", { url: `${baseUrl}${urlPath}` });
      await Promise.race([loaded, sleep(12000)]);
      await cdp.eval("document.fonts ? document.fonts.ready : Promise.resolve()");
      await cdp.eval(`new Promise((resolve) => {
        const t0 = Date.now();
        const tick = () => {
          const mark = document.querySelector('a.mark');
          const hydrated = mark && Object.keys(mark).some(k => k.startsWith('__reactProps$') || k.startsWith('__reactFiber$'));
          if (hydrated || Date.now() - t0 > 6000) resolve(Boolean(hydrated));
          else setTimeout(tick, 50);
        };
        tick();
      })`);
      await sleep(250);
    }

    async function realClick(selector) {
      const pt = await cdp.eval(`(async () => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        el.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'center' });
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const hit = document.elementFromPoint(x, y);
        return { x, y, w: r.width, h: r.height, hitIsTarget: hit === el || el.contains(hit) };
      })()`);
      assert(pt && pt.w > 0 && pt.h > 0 && pt.hitIsTarget, `Element not clickable: ${selector}`);
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y, button: "none" });
      await sleep(30);
      await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      await sleep(30);
      await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
      await sleep(150);
    }

    async function realKey(key, code, vk, text = undefined) {
      const b = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk };
      await cdp.send("Input.dispatchKeyEvent", text !== undefined ? { type: "keyDown", ...b, text, unmodifiedText: text } : { type: "keyDown", ...b });
      await sleep(30);
      await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", ...b });
      await sleep(120);
    }

    async function inspectLogo() {
      return await cdp.eval(`(() => {
        const a = document.querySelector('header a.mark');
        const img = a ? a.querySelector('img') : null;
        const svg = a ? a.querySelector('svg') : null;
        const r = a ? a.getBoundingClientRect() : null;
        const ir = img ? img.getBoundingClientRect() : null;
        const acs = a ? getComputedStyle(a) : null;
        const ics = img ? getComputedStyle(img) : null;
        return {
          hasMark: Boolean(a),
          pathname: a ? new URL(a.href).pathname : null,
          ariaLabel: a?.getAttribute('aria-label'),
          hasOldSvg: Boolean(svg),
          hasImg: Boolean(img),
          imgSrc: img?.getAttribute('src'),
          complete: img?.complete,
          naturalWidth: img?.naturalWidth,
          naturalHeight: img?.naturalHeight,
          markW: r ? Math.round(r.width) : null,
          markH: r ? Math.round(r.height) : null,
          imgW: ir ? Math.round(ir.width) : null,
          imgH: ir ? Math.round(ir.height) : null,
          isolation: acs?.isolation,
          mixBlendMode: ics?.mixBlendMode,
        };
      })()`);
    }

    async function readCarouselState() {
      return await cdp.eval(`(() => {
        const fig = document.querySelector('figure[aria-label="Portraits of Abdulganiyyu Mustapha Muhammad"]');
        if (!fig) return null;
        const btn = fig.querySelector('button[data-paused]');
        const mask = fig.querySelector('[class*="mask"]');
        const track = fig.querySelector('[class*="track"]');
        const cs = track ? getComputedStyle(track) : null;
        const anim = track ? track.getAnimations()[0] : null;
        let tx = 0;
        if (cs && cs.transform && cs.transform !== 'none') tx = new DOMMatrixReadOnly(cs.transform).m41;
        const maskW = mask ? mask.getBoundingClientRect().width : 0;
        return {
          dataPaused: btn?.getAttribute('data-paused') ?? null,
          ariaLabel: btn?.getAttribute('aria-label') ?? null,
          computedPlayState: cs?.animationPlayState ?? null,
          animationName: cs?.animationName ?? null,
          switchDisplay: btn ? getComputedStyle(btn).display : null,
          currentTime: anim ? Number(anim.currentTime) : null,
          duration: anim ? Number(anim.effect?.getTiming?.().duration) : null,
          slidePct: maskW > 0 ? Math.round(Math.abs((tx / maskW) * 100) * 100) / 100 : 0,
        };
      })()`);
    }

    async function capture(name) {
      if (!screenshotsDir) return;
      const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
      const file = path.join(screenshotsDir, name);
      fs.writeFileSync(file, Buffer.from(data, "base64"));
      report.screenshots[name] = file;
    }

    // 1. Desktop / (1440x900)
    await setViewport(1440, 900, false);
    await goto("/", "home-1440");
    report.navbarLogo.homeDesktop = await inspectLogo();
    const iconEv = iconResponses.find((e) => e.page === "home-1440" && e.type === "Image") || iconResponses.find((e) => e.page === "home-1440");
    assert(iconEv && iconEv.status === 200, "Missing /icon.png response on home");
    const iconBody = await cdp.send("Network.getResponseBody", { requestId: iconEv.requestId });
    const iconBuf = iconBody.base64Encoded ? Buffer.from(iconBody.body, "base64") : Buffer.from(iconBody.body, "utf8");
    const iconExpectedSha = outDir && fs.existsSync(path.join(outDir, "icon.png"))
      ? sha256(fs.readFileSync(path.join(outDir, "icon.png")))
      : null;
    report.iconVerified = {
      status: iconEv.status,
      bytes: iconBuf.length,
      sha256: sha256(iconBuf),
      matchesOut: iconExpectedSha ? sha256(iconBuf) === iconExpectedSha : null,
    };
    await capture("qa-home-1440.png");

    // Breakpoints & overflow on /
    for (const w of [320, 390, 760, 761, 768, 1024, 1440]) {
      await setViewport(w, w <= 760 ? 844 : 900, w <= 760);
      const l = await inspectLogo();
      report.breakpoints[w] = { markW: l.markW, markH: l.markH };
      if ([320, 390, 768, 1024, 1440].includes(w)) {
        const ov = await cdp.eval(`({ innerWidth: window.innerWidth, scrollWidth: document.documentElement.scrollWidth, overflow: document.documentElement.scrollWidth > window.innerWidth })`);
        report.overflow[`home-${w}`] = ov;
        assert(!ov.overflow, `Overflow on / at ${w}px`);
      }
    }
    await setViewport(1440, 900, false);

    // 2. Portrait carousel controls & 15s automatic loop
    const initA = await readCarouselState();
    await sleep(300);
    const initB = await readCarouselState();
    report.carousel.initial = { ...initA, advanceDeltaMs: Math.round((initB.currentTime - initA.currentTime) * 100) / 100 };
    const swSel = 'figure[aria-label="Portraits of Abdulganiyyu Mustapha Muhammad"] button[data-paused]';
    for (let c = 1; c <= 2; c++) {
      await realClick(swSel);
      const pA = await readCarouselState(); await sleep(300); const pB = await readCarouselState();
      await realClick(swSel);
      const rA = await readCarouselState(); await sleep(300); const rB = await readCarouselState();
      report.carousel.pointerCycles.push({
        cycle: c,
        pause: { dataPaused: pB.dataPaused, ariaLabel: pB.ariaLabel, playState: pB.computedPlayState, deltaMs: Math.round(Math.abs(pB.currentTime - pA.currentTime) * 100) / 100 },
        resume: { dataPaused: rB.dataPaused, ariaLabel: rB.ariaLabel, playState: rB.computedPlayState, deltaMs: Math.round((rB.currentTime - rA.currentTime) * 100) / 100 },
      });
    }
    for (const kp of [
      { cycle: 1, key: [" ", "Space", 32, " "] },
      { cycle: 2, key: ["Enter", "Enter", 13, "\r"] },
    ]) {
      await realKey(...kp.key);
      const pA = await readCarouselState(); await sleep(300); const pB = await readCarouselState();
      await realKey(...kp.key);
      const rA = await readCarouselState(); await sleep(300); const rB = await readCarouselState();
      report.carousel.keyboardCycles.push({
        cycle: kp.cycle, key: kp.key[1],
        pause: { dataPaused: pB.dataPaused, ariaLabel: pB.ariaLabel, playState: pB.computedPlayState, deltaMs: Math.round(Math.abs(pB.currentTime - pA.currentTime) * 100) / 100 },
        resume: { dataPaused: rB.dataPaused, ariaLabel: rB.ariaLabel, playState: rB.computedPlayState, deltaMs: Math.round((rB.currentTime - rA.currentTime) * 100) / 100 },
      });
    }
    const loopSamples = [];
    const t0 = Date.now();
    while (Date.now() - t0 < 16400) {
      const st = await readCarouselState();
      loopSamples.push({ t: Math.round(st.currentTime), pct: st.slidePct, playState: st.computedPlayState, dataPaused: st.dataPaused });
      await sleep(400);
    }
    const pcts = loopSamples.map((s) => s.pct);
    let wrapped = false;
    for (let i = 1; i < loopSamples.length; i++) {
      if (loopSamples[i - 1].pct > 180 && loopSamples[i].pct < 20) { wrapped = true; break; }
    }
    report.carousel.fullLoop = {
      samples: loopSamples.length,
      advancedMs: loopSamples[loopSamples.length - 1].t - loopSamples[0].t,
      allRunning: loopSamples.every((s) => s.playState === "running" && s.dataPaused === "false"),
      seen0: pcts.some((p) => p <= 5),
      seen100: pcts.some((p) => p >= 95 && p <= 105),
      seen200: pcts.some((p) => p >= 195 && p <= 205),
      seenLate: pcts.some((p) => p >= 250),
      maxSlidePct: Math.max(...pcts),
      wrapped,
    };

    // Reduced motion check
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await sleep(120);
    const rm = await readCarouselState();
    report.carousel.reducedMotion = { animationName: rm.animationName, switchDisplay: rm.switchDisplay };
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });

    // 3. Dynamic project & blog browser RSC navigation + /projects filter
    await goto("/projects", "projects-1440");
    report.navbarLogo.projectsDesktop = await inspectLogo();
    await capture("qa-projects-1440.png");
    report.projectsFilter = await cdp.eval(`(async () => {
      const btns = [...document.querySelectorAll('.filter-row button')];
      const web3 = btns.find(b => /Web3/i.test(b.textContent || ''));
      const all0 = document.body.innerText.match(/SHOWING\\s+\\d+\\s+OF\\s+\\d+\\s+PROJECTS/i)?.[0] || null;
      let filtered = null, reset = null;
      if (web3) {
        web3.click();
        await new Promise(r => setTimeout(r, 120));
        filtered = document.body.innerText.match(/SHOWING\\s+\\d+\\s+OF\\s+\\d+\\s+PROJECTS/i)?.[0] || null;
        const allBtn = btns.find(b => /^All\\b/i.test((b.textContent || '').trim()));
        if (allBtn) { allBtn.click(); await new Promise(r => setTimeout(r, 120)); }
        reset = document.body.innerText.match(/SHOWING\\s+\\d+\\s+OF\\s+\\d+\\s+PROJECTS/i)?.[0] || null;
      }
      return { all0, filtered, reset };
    })()`);

    // Overflow on /projects
    for (const w of [320, 390, 768, 1024, 1440]) {
      await setViewport(w, w <= 760 ? 844 : 900, w <= 760);
      const ov = await cdp.eval(`({ innerWidth: window.innerWidth, scrollWidth: document.documentElement.scrollWidth, overflow: document.documentElement.scrollWidth > window.innerWidth })`);
      report.overflow[`projects-${w}`] = ov;
      assert(!ov.overflow, `Overflow on /projects at ${w}px`);
    }

    // Verify dynamic project and blog routes trigger dotted RSC payload loads
    await setViewport(1440, 900, false);
    await goto("/projects", "rsc-nav-project");
    await sleep(600);
    await realClick('a[href="/projects/mandate-ai"]');
    await sleep(600);
    await goto("/blog", "rsc-nav-blog");
    await sleep(600);
    await realClick('a[href="/blog/building-vericred-decentralized-academic-credential-verification"]');
    await sleep(600);

    // 4. Keyboard Tab -> a.mark -> Enter home navigation
    await goto("/projects", "kbd-home");
    let focusedMark = false, outline = null;
    for (let t = 0; t < 6; t++) {
      await realKey("Tab", "Tab", 9);
      const act = await cdp.eval(`(() => { const el = document.activeElement; const cs = el ? getComputedStyle(el) : null; return { isMark: el?.matches?.('a.mark') ?? false, outline: cs ? { style: cs.outlineStyle, width: cs.outlineWidth, color: cs.outlineColor } : null }; })()`);
      if (act.isMark) { focusedMark = true; outline = act.outline; break; }
    }
    await realKey("Enter", "Enter", 13, "\r");
    let homePath = "";
    for (let i = 0; i < 40; i++) {
      await sleep(100);
      homePath = await cdp.eval("location.pathname");
      if (homePath === "/") break;
    }
    report.keyboardNavHome = { focusedMark, outline, navigatedTo: homePath };

    // 5. Mobile home screenshot + genuine pointer/keyboard mobile menu (zero artificial .focus())
    await setViewport(390, 844, true);
    await goto("/", "home-390");
    report.navbarLogo.homeMobile = await inspectLogo();
    await capture("qa-home-390.png");

    await goto("/projects", "mobile-menu");
    const readMenu = async () => await cdp.eval(`(() => {
      const t = document.querySelector('.menu-toggle');
      const n = document.querySelector('#nav');
      return { expanded: t?.getAttribute('aria-expanded'), navShown: n?.classList?.contains('shown') ?? false, activeIsToggle: document.activeElement === t };
    })()`);
    await realClick(".menu-toggle");
    const pointerOpen = await readMenu();
    await realKey("Escape", "Escape", 27);
    const pointerEsc = await readMenu();
    await realKey(" ", "Space", 32, " ");
    const kbdSpaceOpen = await readMenu();
    await realKey("Escape", "Escape", 27);
    const kbdSpaceEsc = await readMenu();
    await realKey("Enter", "Enter", 13, "\r");
    const kbdEnterOpen = await readMenu();
    await realKey("Escape", "Escape", 27);
    const kbdEnterEsc = await readMenu();
    await realClick(".menu-toggle");
    await realClick("a.mark");
    let markNav = "";
    for (let i = 0; i < 40; i++) {
      await sleep(100);
      markNav = await cdp.eval("location.pathname");
      if (markNav === "/") break;
    }
    const afterMark = await readMenu();
    report.mobileMenu = { pointerOpen, pointerEsc, kbdSpaceOpen, kbdSpaceEsc, kbdEnterOpen, kbdEnterEsc, markNav, afterMark };

    const dynamicProjectRsc = report.dynamicRscRequests.some((r) => r.url.includes("__next.projects.$d$slug.__PAGE__.txt") && r.status === 200);
    const dynamicBlogRsc = report.dynamicRscRequests.some((r) => r.url.includes("__next.blog.$d$slug.__PAGE__.txt") && r.status === 200);
    report.dynamicRscVerified = { dynamicProjectRsc, dynamicBlogRsc };

    report.ok =
      report.iconVerified.status === 200 &&
      (report.iconVerified.matchesOut !== false) &&
      report.navbarLogo.homeDesktop?.hasImg &&
      !report.navbarLogo.homeDesktop?.hasOldSvg &&
      report.breakpoints[760]?.markW === 44 &&
      report.breakpoints[761]?.markW === 54 &&
      report.carousel.pointerCycles.every((c) => c.pause.deltaMs < 5 && c.resume.deltaMs >= 150) &&
      report.carousel.keyboardCycles.every((c) => c.pause.deltaMs < 5 && c.resume.deltaMs >= 150) &&
      report.carousel.fullLoop?.allRunning &&
      report.carousel.fullLoop?.wrapped &&
      report.carousel.fullLoop?.seen0 &&
      report.carousel.fullLoop?.seen100 &&
      report.carousel.fullLoop?.seen200 &&
      report.carousel.fullLoop?.seenLate &&
      report.carousel.reducedMotion?.animationName === "none" &&
      report.carousel.reducedMotion?.switchDisplay === "none" &&
      report.keyboardNavHome?.focusedMark &&
      report.keyboardNavHome?.navigatedTo === "/" &&
      report.mobileMenu?.pointerOpen?.activeIsToggle &&
      !report.mobileMenu?.pointerEsc?.navShown &&
      report.mobileMenu?.kbdSpaceOpen?.navShown &&
      !report.mobileMenu?.kbdSpaceEsc?.navShown &&
      report.mobileMenu?.kbdEnterOpen?.navShown &&
      !report.mobileMenu?.kbdEnterEsc?.navShown &&
      report.mobileMenu?.markNav === "/" &&
      !report.mobileMenu?.afterMark?.navShown &&
      dynamicProjectRsc &&
      dynamicBlogRsc &&
      report.sameOriginFailures.length === 0 &&
      report.pageErrors.length === 0 &&
      report.consoleErrors.length === 0;

    if (reportPath) {
      fs.mkdirSync(path.dirname(reportPath), { recursive: true });
      fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");
    }
    return report;
  } finally {
    if (cdp) cdp.close();
    try { browserProc.kill(); } catch {}
    await sleep(300);
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = parseCliArgs(process.argv.slice(2));
  runBrowserQa({
    url: typeof args.url === "string" ? args.url : undefined,
    out: typeof args.out === "string" ? args.out : undefined,
    screenshotsDir: typeof args["screenshots-dir"] === "string" ? args["screenshots-dir"] : undefined,
    browser: typeof args.browser === "string" ? args.browser : undefined,
    cdpPort: typeof args["cdp-port"] === "string" ? args["cdp-port"] : undefined,
    blockExternal: Boolean(args["block-external"]),
    report: typeof args.report === "string" ? args.report : undefined,
  })
    .then((r) => {
      console.log(JSON.stringify(r, null, 2));
      if (!r.ok) process.exit(1);
    })
    .catch((err) => {
      console.error(`qa:hosting failed: ${err.message}`);
      process.exit(1);
    });
}
