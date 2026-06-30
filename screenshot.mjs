import { mkdir, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

// Try the puppeteer install referenced in CLAUDE.md, then fall back to a
// locally-installed puppeteer in this project.
const CANDIDATE_PATHS = [
  "C:/Users/nateh/AppData/Local/Temp/puppeteer-test/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js",
  "puppeteer",
];

async function loadPuppeteer() {
  for (const p of CANDIDATE_PATHS) {
    try {
      const mod = await import(p);
      return mod.default ?? mod;
    } catch {}
  }
  throw new Error(
    "Puppeteer not found. Install it with `npm i puppeteer` in the project root, then re-run."
  );
}

const url = process.argv[2] || "http://localhost:3000";
const label = process.argv[3] ? `-${process.argv[3]}` : "";

const outDir = join(process.cwd(), "temporary screenshots");
await mkdir(outDir, { recursive: true });

// auto-increment N
let n = 1;
try {
  const files = await readdir(outDir);
  const nums = files
    .map((f) => /^screenshot-(\d+)/.exec(f))
    .filter(Boolean)
    .map((m) => +m[1]);
  if (nums.length) n = Math.max(...nums) + 1;
} catch {}

const outPath = join(outDir, `screenshot-${n}${label}.png`);

const puppeteer = await loadPuppeteer();
const browser = await puppeteer.launch({ headless: "new", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
// Emulate reduced motion so the scroll-hijack hero renders expanded and all
// reveal-on-scroll sections are visible for a clean full-page capture.
await page.emulateMediaFeatures([
  { name: "prefers-reduced-motion", value: "reduce" },
]);
await page.goto(url, { waitUntil: "networkidle2", timeout: 60000 });
await new Promise((r) => setTimeout(r, 1200));
await page.screenshot({ path: outPath, fullPage: true });
await browser.close();
console.log("Saved", outPath);
