// thumbnailService.js — Puppeteer (lazy-required) + hash-keyed PNG cache.
// If Puppeteer is unavailable, the service throws a tagged error so the route
// can fall back to iframe-only rendering.

const fs = require("fs");
const path = require("path");

let puppeteerCache;
function loadPuppeteer() {
  if (puppeteerCache !== undefined) return puppeteerCache;
  try {
    puppeteerCache = require("puppeteer");
  } catch {
    puppeteerCache = null;
  }
  return puppeteerCache;
}

function makeThumbnailService({ templateStore }) {
  let browserPromise = null;

  function getBrowser() {
    const puppeteer = loadPuppeteer();
    if (!puppeteer) {
      const err = new Error("puppeteer-unavailable");
      err.code = "PUPPETEER_UNAVAILABLE";
      throw err;
    }
    if (!browserPromise) {
      browserPromise = puppeteer.launch({
        headless: "new",
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      });
    }
    return browserPromise;
  }

  async function renderToFile(html, outPath, { width = 1200, height = 800 } = {}) {
    const browser = await getBrowser();
    const page = await browser.newPage();
    try {
      await page.setViewport({ width, height, deviceScaleFactor: 1 });
      await page.setContent(html, { waitUntil: "networkidle0", timeout: 8000 });
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      await page.screenshot({ path: outPath, type: "png", fullPage: false });
    } finally {
      await page.close();
    }
  }

  async function thumbnailFor(template, renderHtml) {
    const out = templateStore.thumbPath(template.thumbHash);
    if (fs.existsSync(out)) return out;
    await renderToFile(renderHtml, out);
    return out;
  }

  async function shutdown() {
    if (browserPromise) {
      try {
        const b = await browserPromise;
        await b.close();
      } catch {
        // ignore
      }
      browserPromise = null;
    }
  }

  return { thumbnailFor, renderToFile, shutdown, isAvailable: () => Boolean(loadPuppeteer()) };
}

module.exports = { makeThumbnailService };
