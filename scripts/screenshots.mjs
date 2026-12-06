// Generates the Chrome Web Store screenshots (1280x800) in the languages the
// plugin supports. Simplified Chinese shows one Mir Korabley and one World of
// Warships page; the other languages show Mir Korabley.
//
// Run: node scripts/build.mjs && node scripts/screenshots.mjs
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';

const BUNDLE = 'dist/g3d-shipname.user.js';
const OUTPUT_DIR = 'assets/screenshots';
const VIEWPORT = { width: 1280, height: 800 };
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';

/**
 * `heading` is the section heading to scroll to the top of the viewport, so
 * every screenshot starts at a meaningful list instead of the page header.
 */
const SHOTS = [
  {
    name: 'store-zh-CN-mk',
    url: 'https://gamemodels3d.com/zh-cn/games/mirkorabley/nation/japan',
    heading: '战列舰',
  },
  {
    name: 'store-zh-CN-wows',
    url: 'https://gamemodels3d.com/zh-cn/games/worldofwarships/nation/japan',
    heading: '驱逐舰',
  },
  {
    name: 'store-en-mk',
    url: 'https://gamemodels3d.com/en/games/mirkorabley/nation/japan',
    heading: 'Battleships',
  },
  {
    name: 'store-de-mk',
    url: 'https://gamemodels3d.com/de/games/mirkorabley/nation/germany',
    heading: 'Schlachtschiffe',
  },
  {
    name: 'store-es-mk',
    url: 'https://gamemodels3d.com/es/games/mirkorabley/nation/germany',
    heading: 'Acorazados',
  },
  {
    name: 'store-ja-mk',
    url: 'https://gamemodels3d.com/ja/games/mirkorabley/nation/japan',
    heading: '戦艦',
  },
];

const bundle = await readFile(BUNDLE, 'utf8');
await mkdir(OUTPUT_DIR, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ userAgent: USER_AGENT, viewport: VIEWPORT, deviceScaleFactor: 1 });

for (const shot of SHOTS) {
  const page = await context.newPage();
  await page.addInitScript({ content: bundle });
  const response = await page.goto(shot.url, { waitUntil: 'load', timeout: 90_000 });
  if (!response?.ok()) throw new Error(`${shot.name}: HTTP ${response?.status()} for ${shot.url}`);
  await page.waitForTimeout(1200);
  await page.keyboard.press('Escape').catch(() => {});
  await page.addStyleTag({
    content: 'html { scrollbar-width: none !important; } ::-webkit-scrollbar { width: 0 !important; height: 0 !important; }',
  });

  await page.evaluate(({ heading }) => {
    const target = [...document.querySelectorAll('h2')].find((element) => (element.textContent ?? '').trim() === heading);
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo(0, Math.max(0, Math.min(maxScroll, top - 80)));
  }, shot);
  await page.waitForTimeout(500);

  const path = `${OUTPUT_DIR}/${shot.name}.png`;
  await page.screenshot({ path, fullPage: false });
  const size = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    height: window.innerHeight,
  }));
  console.log(`wrote ${path} (${size.width}x${size.height})`);
  await page.close();
}

await browser.close();
