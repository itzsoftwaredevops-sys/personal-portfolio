import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const OUT_DIR = path.resolve(process.cwd(), "public/og");
const TMP_DIR = path.resolve(process.cwd(), ".next-og-tmp");
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const BROWSER_CANDIDATES = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];
const BROWSER = BROWSER_CANDIDATES.find((p) => fs.existsSync(p));
if (!BROWSER) {
  console.error("No Chrome or Edge executable found.");
  process.exit(1);
}

const CARDS = [
  {
    file: "default.png",
    eyebrow: "PORTFOLIO · NIGERIA",
    title: "Abdulganiyyu Mustapha Muhammad",
    subtitle: "Software Engineer & Blockchain Developer · Itz Software DevOps",
    image: null,
  },
  {
    file: "mandate-ai.png",
    eyebrow: "AI ENGINEERING · RELEASE CANDIDATE",
    title: "MANDATE AI",
    subtitle: "The Trust & Control Plane for Autonomous AI Agents",
    image: "public/images/projects/mandate-ai-banner.jpg",
  },
  {
    file: "vericred.png",
    eyebrow: "BLOCKCHAIN / WEB3 · PUBLIC PROTOTYPE",
    title: "VeriCred",
    subtitle: "Deterministic academic credential verification prototype",
    image: "public/images/projects/vericred-banner.jpg",
  },
  {
    file: "rebirth-os.png",
    eyebrow: "FULL-STACK · BYZANTINE NEXUS NG",
    title: "REBIRTH OS",
    subtitle: "Digital circular-economy platform for traceable EEE recovery",
    image: "public/images/projects/rebirth-os-banner.jpg",
  },
  {
    file: "codemind-ai.png",
    eyebrow: "DEVELOPER TOOLS · LOCAL DEVELOPMENT",
    title: "CODEMIND AI",
    subtitle: "Codebase intelligence, static analysis & architecture mapping",
    image: "public/images/projects/codemind-ai-banner.jpg",
  },
  {
    file: "orbit-trust.png",
    eyebrow: "STELLAR & SOROBAN · TESTNET PROTOCOL 30",
    title: "ORBIT TRUST",
    subtitle: "Programmable trust & coordination for AI agents on Stellar",
    image: "public/images/projects/orbit-trust-banner.jpg",
  },
  {
    file: "geobal-intelligence.png",
    eyebrow: "FULL-STACK · ALPHA RESEARCH",
    title: "GEOBAL INTELLIGENCE",
    subtitle: "Agricultural intelligence & food-security platform",
    image: "public/images/projects/geobal-intelligence-banner.jpg",
  },
];

function imgDataUrl(relPath) {
  if (!relPath) return null;
  const full = path.resolve(process.cwd(), relPath);
  if (!fs.existsSync(full)) return null;
  const ext = path.extname(full).toLowerCase() === ".png" ? "png" : "jpeg";
  const b64 = fs.readFileSync(full).toString("base64");
  return `data:image/${ext};base64,${b64}`;
}

function buildHtml(card) {
  const img = imgDataUrl(card.image);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px; height: 630px; overflow: hidden;
    background: #101010; color: #f4f2eb;
    font-family: "Segoe UI", Arial, sans-serif;
  }
  .frame {
    width: 1200px; height: 630px;
    padding: 56px 64px;
    display: grid;
    grid-template-columns: ${img ? "1.15fr 0.85fr" : "1fr"};
    gap: 44px;
    align-items: center;
    border-top: 4px solid #ff7147;
  }
  .left {
    display: flex; flex-direction: column; justify-content: space-between;
    height: 100%;
  }
  .top { display: flex; align-items: center; justify-content: space-between; }
  .mark { color: #f4f2eb; width: 52px; height: 30px; }
  .eyebrow {
    font-family: Consolas, "Courier New", monospace;
    font-size: 14px; letter-spacing: 0.14em; color: #b2b2ad;
    text-transform: uppercase;
  }
  h1 {
    font-size: ${img ? "62px" : "74px"};
    line-height: 1.03; letter-spacing: -0.045em; font-weight: 600;
    margin-bottom: 22px;
  }
  h1 span { color: #ff7147; }
  .sub {
    font-size: 24px; line-height: 1.4; color: #b2b2ad;
    max-width: ${img ? "520px" : "860px"};
  }
  .foot {
    display: flex; align-items: center; justify-content: space-between;
    padding-top: 22px; border-top: 1px solid #323230;
    font-family: Consolas, "Courier New", monospace;
    font-size: 15px; color: #b2b2ad;
  }
  .foot strong { color: #f4f2eb; font-weight: 500; }
  .art {
    width: 100%; height: 340px; border-radius: 12px; overflow: hidden;
    border: 1px solid #323230; background: #0d0d0d;
    display: flex; align-items: center; justify-content: center;
    padding: 12px;
  }
  .art img { width: 100%; height: 100%; object-fit: contain; object-position: center; border-radius: 6px; }
</style>
</head>
<body>
  <div class="frame">
    <div class="left">
      <div class="top">
        <svg class="mark" viewBox="0 0 64 36"><path fill-rule="evenodd" fill="currentColor" d="M0 34 16 2h8l3 21 9-21h7l2 18L55 2h7l2 32h-8l-1-17-10 17h-6l-2-17-7 17H20l-1-7h-7L9 34zm15-14h4l-1-7Z"/></svg>
        <div class="eyebrow">${card.eyebrow}</div>
      </div>
      <div>
        <h1>${card.title}<span>.</span></h1>
        <p class="sub">${card.subtitle}</p>
      </div>
      <div class="foot">
        <strong>Abdulganiyyu Mustapha Muhammad</strong>
        <span>abdulganiyyu-dev.web.app</span>
      </div>
    </div>
    ${img ? `<div class="art"><img src="${img}" alt="" /></div>` : ""}
  </div>
</body>
</html>`;
}

try {
  for (const card of CARDS) {
    const htmlFile = path.join(TMP_DIR, card.file.replace(".png", ".html"));
    const outFile = path.join(OUT_DIR, card.file);
    fs.writeFileSync(htmlFile, buildHtml(card), "utf8");
    const fileUrl = "file:///" + htmlFile.replace(/\\/g, "/");
    execFileSync(
      BROWSER,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--hide-scrollbars",
        "--window-size=1200,630",
        "--default-background-color=101010",
        `--screenshot=${outFile}`,
        fileUrl,
      ],
      { stdio: "pipe", timeout: 25_000 },
    );
    const stat = fs.statSync(outFile);
    console.log(`Generated public/og/${card.file} (${stat.size} bytes)`);
  }
} finally {
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
}
