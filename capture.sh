#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to an evidence directory outside the project}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node - "$PROJECT_DIR" "$CAPTURE_URL" "$CAPTURE_DIR" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { performance } = require('node:perf_hooks');

const [projectArg, url, outputArg] = process.argv.slice(2);
const project = path.resolve(projectArg);
const output = path.resolve(outputArg);
if (output === project || output.startsWith(project + path.sep)) {
  console.error('CAPTURE_DIR must be outside the project source tree.');
  process.exit(1);
}
let target;
try { target = new URL(url); } catch { console.error('CAPTURE_URL is not a valid URL.'); process.exit(1); }
if (!['http:', 'https:'].includes(target.protocol)) { console.error('CAPTURE_URL must use HTTP or HTTPS.'); process.exit(1); }

const runtime = path.join(process.env.HOME || '', '.local/share/omgithub-playwright');
const configFile = path.join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json');
if (!fs.existsSync(configFile)) { console.error(`Playwright configuration is missing: ${configFile}`); process.exit(1); }
const runtimeRequire = createRequire(path.join(runtime, 'package.json'));
let chromium;
try { ({ chromium } = runtimeRequire('playwright')); }
catch (error) { console.error(`Playwright is unavailable: ${error.message}`); process.exit(1); }
const config = JSON.parse(fs.readFileSync(configFile, 'utf8'));
if (process.platform === 'linux') {
  const displayFile = path.join(runtime, 'display');
  if (!fs.existsSync(displayFile)) { console.error(`Browser display metadata is missing: ${displayFile}`); process.exit(1); }
  process.env.DISPLAY ||= ':' + fs.readFileSync(displayFile, 'utf8').trim();
}
const transient = message => Object.assign(new Error(message), { exitCode: 75 });
let browser;
let finalCode = 0;
const totalStart = performance.now();
(async () => {
  const launchStart = performance.now();
  try {
    browser = await chromium.launch({ ...(config.browser?.launchOptions || {}), timeout: 30000 });
  } catch (error) {
    throw transient(`Temporary browser launch failure: ${error.message}`);
  }
  console.log(`Timing browser launch: ${((performance.now() - launchStart) / 1000).toFixed(2)}s`);

  for (const [name, width, height] of [['desktop', 1280, 800], ['mobile', 390, 844]]) {
    const captureStart = performance.now();
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    page.setDefaultTimeout(30000);
    const defects = [];
    page.on('pageerror', error => defects.push(`Page error: ${error.message}`));
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).origin === target.origin) {
        defects.push(`HTTP ${response.status()} for ${response.url()}`);
      }
    });
    let response;
    try {
      response = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    } catch (error) {
      await page.close().catch(() => {});
      throw transient(`Temporary navigation failure for ${url}: ${error.message}`);
    }
    if (!response || response.status() >= 500 || response.status() === 408 || response.status() === 429) {
      await page.close().catch(() => {});
      throw transient(`Preview is temporarily unavailable (HTTP ${response?.status() ?? 'no response'}).`);
    }
    if (!response.ok()) {
      await page.close().catch(() => {});
      throw new Error(`Preview returned HTTP ${response.status()} for ${url}.`);
    }

    const readySelector = process.env.CAPTURE_READY_SELECTOR || 'body';
    try {
      await page.locator(readySelector).waitFor({ state: 'visible', timeout: 30000 });
      await page.waitForFunction(() => document.fonts.status === 'loaded', { timeout: 15000 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    } catch (error) {
      await page.close().catch(() => {});
      throw new Error(`Rendered content did not become ready (${readySelector}): ${error.message}`);
    }
    const rendered = await page.evaluate(() => {
      const body = document.body;
      if (!body || body.children.length === 0) return false;
      if ((body.innerText || '').trim().length > 0) return true;
      return [...body.querySelectorAll('canvas,svg,img,video')].some(element => {
        const box = element.getBoundingClientRect();
        return box.width > 0 && box.height > 0;
      });
    });
    if (!rendered) {
      await page.close().catch(() => {});
      throw new Error(`Rendering defect: no visible page content at ${url}.`);
    }
    await page.waitForTimeout(500);
    const filename = path.join(output, `final-${name}.png`);
    try { await page.screenshot({ path: filename, fullPage: false, timeout: 30000 }); }
    catch (error) {
      await page.close().catch(() => {});
      if (!browser.isConnected() || /timeout|closed|target.*destroyed/i.test(error.message)) throw transient(`Temporary screenshot/browser failure: ${error.message}`);
      throw error;
    }
    await page.close();
    if (defects.length) throw new Error(`Rendering defect on ${name}: ${defects.join('; ')}`);
    console.log(`Captured ${filename} (${width}x${height})`);
    console.log(`Timing ${name} navigation/render/capture: ${((performance.now() - captureStart) / 1000).toFixed(2)}s`);
  }
})().catch(error => {
  finalCode = error.exitCode || 1;
  console.error(error.stack || error.message || error);
}).finally(async () => {
  try { await browser?.close(); }
  catch (error) { console.error(`Browser cleanup failed: ${error.message}`); finalCode ||= 75; }
  console.log(`Timing capture total: ${((performance.now() - totalStart) / 1000).toFixed(2)}s`);
  process.exitCode = finalCode;
});
NODE
