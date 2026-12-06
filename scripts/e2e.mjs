// End-to-end checks against the live gamemodels3d.com pages.
//
// The userscript bundle is injected at document-start into a real Chromium page
// (the same timing the userscript and the extension content script use), then
// the rendered DOM is asserted. `--extension` additionally loads the unpacked
// extension. Chrome extensions with --load-extension only work in a headed
// browser here, so the extension check retries headed when headless fails.
//
// Run: node scripts/build.mjs && node scripts/e2e.mjs [--headed] [--extension]
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const HEADED = process.argv.includes('--headed');
const EXTENSION_MODE = process.argv.includes('--extension');
const EXTENSION_DIR = 'dist/extension';
const SCREENSHOT_DIR = 'test-results/e2e';
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';

await mkdir(SCREENSHOT_DIR, { recursive: true });

if (EXTENSION_MODE) {
  await runExtensionChecks();
} else {
  await runUserscriptChecks();
}

async function runUserscriptChecks() {
  const bundle = await readFile('dist/g3d-shipname.user.js', 'utf8');
  assert.ok(bundle.length > 1000, 'userscript bundle looks empty');

  const browser = await chromium.launch({ headless: !HEADED });
  const context = await browser.newContext({ userAgent: USER_AGENT, viewport: { width: 1440, height: 950 } });
  const pageErrors = [];

  let failures = 0;
  async function check(name, url, assertFn) {
    const page = await context.newPage();
    page.on('pageerror', (error) => pageErrors.push(`${name}: ${error}`));
    await page.addInitScript({ content: bundle });
    const response = await page.goto(url, { waitUntil: 'load', timeout: 90000 });
    assert.ok(response?.ok(), `${name}: HTTP ${response?.status()} for ${url}`);
    await page.waitForTimeout(1200);
    try {
      await assertFn(page);
      console.log(`PASS ${name}`);
    } catch (error) {
      failures += 1;
      console.error(`FAIL ${name}: ${error.message}`);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/fail-${slug(name)}.png` }).catch(() => {});
    }
    await page.screenshot({ path: `${SCREENSHOT_DIR}/${slug(name)}.png` }).catch(() => {});
    await page.close();
  }

  const linkText = (page, selector) => page.locator(selector).first().textContent();

  // -- World of Warships, Simplified Chinese: harmonised names are replaced ----
  await check('wows-zhcn-japan-list', 'https://gamemodels3d.com/zh-cn/games/worldofwarships/nation/japan', async (page) => {
    const yamato = await linkText(page, "a[href$='/vehicle/pjsb018']");
    assert.ok(yamato?.startsWith('大和'), `Yamato link shows ${JSON.stringify(yamato)}`);
    assert.equal(await page.locator("a[href$='/vehicle/pjsb018']").first().getAttribute('title'), '大和');
    const asashio = await linkText(page, "a[href$='/vehicle/pjsd598']");
    assert.ok(asashio?.startsWith('朝潮B'), `Asashio B link shows ${JSON.stringify(asashio)}`);
    const destroyer = await linkText(page, "a[href$='/vehicle/pjsd728']");
    assert.ok(destroyer?.startsWith('时雨'), `Shigure link shows ${JSON.stringify(destroyer)}`);
  });

  await check('wows-zhcn-panasia-list', 'https://gamemodels3d.com/zh-cn/games/worldofwarships/nation/pan_asia', async (page) => {
    const shenyang = await linkText(page, "a[href$='/vehicle/pzsd104']");
    assert.ok(shenyang?.startsWith('沈阳'), `Shenyang link shows ${JSON.stringify(shenyang)}`);
    const anshan = await linkText(page, "a[href$='/vehicle/pzsd506']");
    assert.ok(anshan?.startsWith('鞍山'), `Anshan link shows ${JSON.stringify(anshan)}`);
  });

  await check('wows-zhcn-yamato-detail', 'https://gamemodels3d.com/zh-cn/games/worldofwarships/vehicle/pjsb018', async (page) => {
    assert.equal((await page.locator('h1.pagetitle').textContent())?.trim(), '大和');
    assert.ok((await page.title()).startsWith('大和'), `document.title is ${await page.title()}`);
    const state = await page.evaluate(() => ({
      vehicleName: window._vehicle?.name,
      heading: document.querySelector('h1.pagetitle')?.textContent,
      article: document.querySelector('.encyclopedia_article')?.textContent ?? '',
      hullLabels: [...document.querySelectorAll('#modificator_page_modules p')].map((p) => p.textContent?.trim()),
    }));
    assert.equal(state.vehicleName, '大和', '_vehicle.name not patched');
    assert.ok(state.article.includes('大和'), 'encyclopedia description still uses the harmonised name');
    assert.ok(!state.article.includes('最大的战列舰，鲸'), 'description was not rewritten');
    assert.ok(state.hullLabels.includes('大和'), `hull label not patched: ${JSON.stringify(state.hullLabels)}`);
  });

  // -- CN-server branch: same fix as World of Warships -------------------------
  await check('wows-china-zhcn-japan-list', 'https://gamemodels3d.com/zh-cn/games/wows_china/nation/japan', async (page) => {
    const yamato = await linkText(page, "a[href$='/vehicle/pjsb018']");
    assert.ok(yamato?.startsWith('大和'), `CN-branch Yamato link shows ${JSON.stringify(yamato)}`);
    const asashio = await linkText(page, "a[href$='/vehicle/pjsd598']");
    assert.ok(asashio?.startsWith('朝潮B'), `CN-branch Asashio B link shows ${JSON.stringify(asashio)}`);
  });

  await check('wows-china-zhcn-yamato-detail', 'https://gamemodels3d.com/zh-cn/games/wows_china/vehicle/pjsb018', async (page) => {
    assert.equal((await page.locator('h1.pagetitle').textContent())?.trim(), '大和');
    assert.ok((await page.title()).startsWith('大和'), `document.title is ${await page.title()}`);
  });

  // -- World of Warships, other locales: no-op ---------------------------------
  await check('wows-zhtw-noop', 'https://gamemodels3d.com/zh-tw/games/worldofwarships/nation/japan', async (page) => {
    const yamato = await linkText(page, "a[href$='/vehicle/pjsb018']");
    assert.ok(yamato?.startsWith('Yamato'), `zh-TW WoWs should stay untouched, link shows ${JSON.stringify(yamato)}`);
  });

  // -- Mir Korabley, Simplified Chinese: Lesta index mapping fixed -------------
  await check('mk-zhcn-japan-list', 'https://gamemodels3d.com/zh-cn/games/mirkorabley/nation/japan', async (page) => {
    const yamato = await linkText(page, "a[href$='/vehicle/pjsb018']");
    assert.ok(yamato?.startsWith('大和'), `MK Yamato link shows ${JSON.stringify(yamato)}`);
    const raiju = await linkText(page, "a[href$='/vehicle/pjsb910']");
    assert.ok(raiju?.startsWith('HND雷兽'), `MK pjsb910 should be Lesta's HND Raijū, link shows ${JSON.stringify(raiju)}`);
  });

  await check('mk-zhcn-raiju-detail', 'https://gamemodels3d.com/zh-cn/games/mirkorabley/vehicle/pjsb910', async (page) => {
    assert.equal((await page.locator('h1.pagetitle').textContent())?.trim(), 'HND雷兽');
    assert.ok((await page.title()).startsWith('HND雷兽'), `document.title is ${await page.title()}`);
    const state = await page.evaluate(() => ({
      vehicleName: window._vehicle?.name,
      hullLabels: [...document.querySelectorAll('#modificator_page_modules p')].map((p) => p.textContent?.trim()),
    }));
    assert.equal(state.vehicleName, 'HND雷兽');
    assert.ok(state.hullLabels.includes('HND雷兽'), `hull label not patched: ${JSON.stringify(state.hullLabels)}`);
  });

  // -- Mir Korabley, other locales follow the site language --------------------
  await check('mk-zhtw-japan-list', 'https://gamemodels3d.com/zh-tw/games/mirkorabley/nation/japan', async (page) => {
    const yamato = await linkText(page, "a[href$='/vehicle/pjsb018']");
    assert.ok(yamato?.startsWith('大和'), `MK zh-TW Yamato link shows ${JSON.stringify(yamato)}`);
    const shimakaze = await linkText(page, "a[href$='/vehicle/pjsd012']");
    assert.ok(shimakaze?.startsWith('島風'), `MK zh-TW Shimakaze link shows ${JSON.stringify(shimakaze)}`);
  });

  await check('mk-de-germany-list', 'https://gamemodels3d.com/de/games/mirkorabley/nation/germany', async (page) => {
    const preussen = await linkText(page, "a[href$='/vehicle/pgsb310']");
    assert.ok(preussen?.startsWith('Preußen'), `MK de Preussen link shows ${JSON.stringify(preussen)}`);
  });

  await check('mk-ja-japan-list', 'https://gamemodels3d.com/ja/games/mirkorabley/nation/japan', async (page) => {
    const tachibana = await linkText(page, "a[href$='/vehicle/pjsd001']");
    assert.ok(tachibana?.startsWith('橘'), `MK ja Tachibana link shows ${JSON.stringify(tachibana)}`);
  });

  // -- Dynamic content ----------------------------------------------------------
  await check('mk-zhcn-changelog', 'https://gamemodels3d.com/zh-cn/games/mirkorabley/changelog', async (page) => {
    const links = await page.locator('a').evaluateAll((anchors) =>
      anchors
        .map((anchor) => ({ href: anchor.getAttribute('href') ?? '', text: (anchor.textContent ?? '').trim() }))
        .filter((entry) => /vehicle\//.test(entry.href)),
    );
    assert.ok(links.length > 0, 'no vehicle links found on the changelog page');
    const untranslated = links.filter((entry) => !/[\u3400-\u9fff]/.test(entry.text));
    assert.ok(
      untranslated.length === 0,
      `changelog links without Chinese names: ${untranslated.slice(0, 5).map((e) => `${e.href}=${e.text}`).join(', ')}`,
    );
  });

  await check('search', 'https://gamemodels3d.com/search/?where=site&q=Yamato', async (page) => {
    let resultLinks = page.locator('.search-page h3 a');
    let count = await resultLinks.count();
    if (count === 0) {
      // The site's search backend occasionally returns an empty page; retry once.
      await page.reload({ waitUntil: 'load' });
      await page.waitForTimeout(1200);
      resultLinks = page.locator('.search-page h3 a');
      count = await resultLinks.count();
    }
    if (count === 0) {
      console.warn('  (site search returned no results; skipping search assertion)');
      return;
    }
    const yamato = await page
      .locator(".search-page h3 a[href*='/worldofwarships/vehicle/pjsb018']")
      .first()
      .textContent();
    // On the English site the World of Warships branch is left as-is.
    assert.ok(yamato?.includes('Yamato'), `search result shows ${JSON.stringify(yamato)}`);
  });

  // -- Mainland-China-like environment: no third-party network needed ---------
  {
    const offlineContext = await browser.newContext({ userAgent: USER_AGENT, viewport: { width: 1280, height: 900 } });
    await offlineContext.route('**/*', (route) => {
      const hostname = new URL(route.request().url()).hostname;
      if (hostname === 'gamemodels3d.com' || hostname === 'www.gamemodels3d.com') return route.continue();
      return route.abort();
    });
    let offlineFailures = 0;
    for (const [name, url, selector, expected] of [
      ['offline-wows-list', 'https://gamemodels3d.com/zh-cn/games/worldofwarships/nation/japan', "a[href$='/vehicle/pjsb018']", '大和'],
      ['offline-mk-detail', 'https://gamemodels3d.com/zh-cn/games/mirkorabley/vehicle/pjsb910', 'h1.pagetitle', 'HND雷兽'],
    ]) {
      const page = await offlineContext.newPage();
      await page.addInitScript({ content: bundle });
      await page.goto(url, { waitUntil: 'load', timeout: 90000 });
      await page.waitForTimeout(1200);
      const text = (await page.locator(selector).first().textContent())?.trim();
      if (!text?.startsWith(expected)) {
        offlineFailures += 1;
        console.error(`FAIL ${name}: expected ${expected}, got ${JSON.stringify(text)}`);
      } else {
        console.log(`PASS ${name} (third-party requests blocked)`);
      }
      await page.close();
    }
    await offlineContext.close();
    if (offlineFailures > 0) failures += offlineFailures;
  }

  await browser.close();

  if (pageErrors.length > 0) {
    console.warn(`\npage errors (site or script):\n${[...new Set(pageErrors)].slice(0, 10).join('\n')}`);
  }
  if (failures > 0) {
    console.error(`\n${failures} e2e check(s) failed`);
    process.exitCode = 1;
  } else {
    console.log('\nall e2e checks passed');
  }
}

async function runExtensionChecks() {
  assert.ok(existsSync(`${EXTENSION_DIR}/manifest.json`), 'run scripts/build.mjs first');
  const launch = (headless) =>
    chromium.launchPersistentContext('test-results/chrome-profile', {
      headless,
      args: [
        `--disable-extensions-except=${process.cwd()}\\dist\\extension`,
        `--load-extension=${process.cwd()}\\dist\\extension`,
      ],
    });

  let context = null;
  let localized = false;
  for (const headless of HEADED ? [false] : [true, false]) {
    context = await launch(headless);
    const page = await context.newPage();
    await page.goto('https://gamemodels3d.com/zh-cn/games/worldofwarships/vehicle/pjsb018', {
      waitUntil: 'load',
      timeout: 90000,
    });
    await page.waitForTimeout(1800);
    localized = await page.evaluate(() => Boolean(window.__G3D_L10N__));
    const heading = (await page.locator('h1.pagetitle').textContent())?.trim();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/extension-yamato.png` }).catch(() => {});
    await context.close();
    if (localized) {
      assert.equal(heading, '大和', `extension page shows ${JSON.stringify(heading)}`);
      console.log(`extension runtime check passed (${headless ? 'headless' : 'headed'})`);
      return;
    }
    console.warn(`extension check did not run in ${headless ? 'headless' : 'headed'} mode; retrying...`);
  }
  console.error('cannot verify the extension runtime in this environment; run with --headed or load dist/extension manually.');
  process.exitCode = 1;
}

function slug(value) {
  return value.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
}
