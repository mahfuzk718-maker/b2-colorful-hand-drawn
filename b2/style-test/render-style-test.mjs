// Renders the B2 style-test stills (PNG only - no video).
// Usage: node b2/style-test/render-style-test.mjs
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';

// Use a local playwright if installed, otherwise the global one.
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch {
  const globalRoot = execSync('npm root -g').toString().trim();
  pw = require(path.join(globalRoot, 'playwright'));
}
const { chromium } = pw;
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const tokens = JSON.parse(readFileSync(path.join(here, '../style/b2-tokens.json'), 'utf8'));
const outDir = path.join(here, 'output');
mkdirSync(outDir, { recursive: true });

const jobs = [
  { mode: '16x9', w: 1920, h: 1080, out: 'b2-style-test-16x9.png' },
  { mode: '9x16', w: 1080, h: 1920, out: 'b2-style-test-9x16.png' },
  { mode: 'board', w: 1920, h: 1080, out: 'b2-style-board.png' },
];

const browser = await chromium.launch();
for (const j of jobs) {
  const page = await browser.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error(`[${j.mode}]`, e.message));
  await page.addInitScript((t) => { window.B2_TOKENS = t; }, tokens);
  await page.goto(pathToFileURL(path.join(here, 'style-test.html')).href + `?mode=${j.mode}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  await page.screenshot({ path: path.join(outDir, j.out), clip: { x: 0, y: 0, width: j.w, height: j.h } });
  console.log('wrote', j.out);
  await page.close();
}
await browser.close();
