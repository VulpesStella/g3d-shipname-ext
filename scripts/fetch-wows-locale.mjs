// Downloads the official World of Warships (WGC) locale packages and builds the
// Simplified Chinese ship-name snapshot used by the plugin.
//
// Primary source is the `zh_sg` (Singapore Simplified Chinese) locale: the
// regular `zh` locale carries the CN-server harmonised names that
// gamemodels3d already shows and must not be used as the primary source.
// `zh_sg` leaves some collaboration ships untranslated, so the CN locale is
// used only when it has a real multi-character translation, and the Japanese
// locale supplies the Japanese ship names (converted to Simplified Chinese)
// for the ARP/AL/HSF variants.
//
// Requires the Rust toolchain and:
//   cargo install gc-download --locked
//
// Usage:
//   node scripts/fetch-wows-locale.mjs                 # download + extract + write
//   node scripts/fetch-wows-locale.mjs --mo FILE       # parse an existing zh_sg .mo
//   node scripts/fetch-wows-locale.mjs --list-locales  # list locale files only
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import * as OpenCC from 'opencc-js';
import { parseMo } from './lib/mo.mjs';

const GAME = 'WOWS.WW.PRODUCTION';
const PRIMARY_LOCALE = 'zh_sg';
const FALLBACK_LOCALES = ['zh', 'ja'];
const DOWNLOAD_DIR = '.development/wows-locale';
const OUTPUT = 'data/wows/zh-CN.json';

// Ship keys are IDS_ + 7-8 character ship index, e.g. IDS_PJSB018. The nation
// code check rejects battle-mode keys such as IDS_PCVE004.
const SHIP_KEY_RE = /^IDS_(P[A-Z]{3}\d{3,4})$/;
const NATION_CODES = new Set(['AS', 'BS', 'FS', 'GS', 'HS', 'IS', 'JS', 'RS', 'SS', 'US', 'VS', 'WS', 'XS', 'ZS']);

// Japanese submarine designations and collab ships stay Latin in the Chinese
// community even though the Japanese locale spells submarines with 伊.
const KEEP_LATIN = {
  pjss518: 'I-56',
  pjss720: "I-56 '44",
  pjsx701: 'ARP I-401',
  pjsx702: 'ARP I-401',
};

const jpToCn = OpenCC.Converter({ from: 'jp', to: 'cn' });

const args = process.argv.slice(2);
const moArgumentIndex = args.indexOf('--mo');
const explicitMo = moArgumentIndex >= 0 ? args[moArgumentIndex + 1] : null;
const listLocales = args.includes('--list-locales');

await main();

async function main() {
  let primaryBytes;
  let zhBytes = null;
  let jaBytes = null;
  let gameVersion = null;
  let localeFiles = [];

  if (explicitMo) {
    primaryBytes = await readFile(explicitMo);
    console.log(`using ${explicitMo} (fallback locales unavailable in --mo mode)`);
  } else {
    const gcDownload = findGcDownload();
    console.log(`using ${gcDownload}`);

    const games = runCommand(gcDownload, ['-b', 'wgc', 'games']);
    if (!games.includes(GAME)) {
      throw new Error(`${GAME} not found in the WGC showroom (run gc-download -b wgc games)`);
    }

    const list = runCommand(gcDownload, ['-b', 'wgc', 'list', GAME]);
    const versionMatch = list.match(/Latest version:\s+(\S+)/i);
    gameVersion = versionMatch?.[1] ?? null;
    const buildId = gameVersion?.split('.').pop() ?? null;
    console.log(`game version: ${gameVersion ?? 'unknown'}`);

    const index = runCommand(gcDownload, ['-b', 'wgc', 'extract', GAME, 'locale', '--list']);
    localeFiles = parseLocaleIndex(index);
    const globalMoCount = localeFiles.filter((file) => file.endsWith('global.mo')).length;
    console.log(`locale package contains ${localeFiles.length} files (${globalMoCount} global.mo)`);
    if (listLocales) {
      for (const file of localeFiles) console.log(`  ${file}`);
      return;
    }

    const extract = async (locale, required) => {
      const path = chooseLocaleFile(localeFiles, buildId, locale);
      if (!path) {
        if (required) throw new Error(`no ${locale} global.mo in the locale package`);
        console.warn(`warning: no ${locale} global.mo in the locale package; skipping fallback`);
        return null;
      }
      console.log(`extracting ${path}`);
      runCommand(gcDownload, ['-b', 'wgc', 'extract', GAME, 'locale', path, '-d', DOWNLOAD_DIR]);
      const extracted = `${DOWNLOAD_DIR}/${path}`.replace(/\\/g, '/');
      if (!existsSync(extracted)) throw new Error(`expected extracted file at ${extracted}`);
      return readFile(extracted);
    };

    primaryBytes = await extract(PRIMARY_LOCALE, true);
    for (const locale of FALLBACK_LOCALES) {
      if (locale === 'zh') zhBytes = await extract(locale, false);
      if (locale === 'ja') jaBytes = await extract(locale, false);
    }
  }

  if (listLocales) {
    for (const file of localeFiles) console.log(file);
    return;
  }

  const primary = extractShipNames(parseMo(toBytes(primaryBytes)));
  const zh = zhBytes ? extractShipNames(parseMo(toBytes(zhBytes))) : {};
  const ja = jaBytes ? extractShipNames(parseMo(toBytes(jaBytes))) : {};
  console.log(`names: zh_sg=${Object.keys(primary).length}, zh=${Object.keys(zh).length}, ja=${Object.keys(ja).length}`);

  const names = {};
  const sources = { zh_sg: 0, zh: 0, ja: 0 };
  for (const [id, zhSgName] of Object.entries(primary)) {
    let name = null;
    if (KEEP_LATIN[id]) {
      name = KEEP_LATIN[id];
    } else if (hasCjk(zhSgName)) {
      name = zhSgName;
      sources.zh_sg += 1;
    } else if (looksTranslated(zh[id])) {
      name = zh[id];
      sources.zh += 1;
    } else if (hasCjk(ja[id])) {
      name = japaneseNameToChinese(ja[id]);
      sources.ja += 1;
    } else {
      name = zhSgName;
      sources.zh_sg += 1;
    }
    names[id] = name;
  }
  console.log(`sources: zh_sg=${sources.zh_sg}, zh fallback=${sources.zh}, ja fallback=${sources.ja}`);

  // --- Sanity checks: proper names, not the harmonised CN-server ones. ------
  const sampleExpectations = [
    ['pjsb018', ['大和']],
    ['pjsd012', ['岛风']],
    ['pjsd598', ['朝潮B']],
    ['pzsd104', ['沈阳']],
    ['pjsb700', ['ARP大和']],
    ['pjsb878', ['炼狱烈焰']],
  ];
  for (const [id, expected] of sampleExpectations) {
    const actual = names[id];
    if (!expected.some((value) => actual === value || actual?.includes(value))) {
      throw new Error(`sanity check failed: ${id} = ${JSON.stringify(actual)} (expected ${expected.join(' / ')})`);
    }
  }
  const harmonisedLeft = Object.entries(names).filter(
    ([id, name]) => id.startsWith('pj') && /^[\u3400-\u9fff]$/.test(name),
  );
  if (harmonisedLeft.length > 5) {
    console.warn(`warning: ${harmonisedLeft.length} single-character Japanese names remain; is this really zh_sg?`);
  }

  const catalogueIds = await readCatalogueIds();
  if (catalogueIds) {
    const missing = [...catalogueIds].filter((id) => !(id in names));
    console.log(`catalogue coverage: ${catalogueIds.size - missing.length}/${catalogueIds.size}`);
    if (missing.length > 0) console.warn(`warning: ${missing.length} catalogue ids have no name: ${missing.slice(0, 10).join(', ')}`);
  }

  const output = {
    $schemaVersion: 1,
    source: 'World of Warships (WGC) locale package',
    sourceGame: GAME,
    sourceUrl: 'https://wargaming.net/',
    gameVersion,
    locales: [PRIMARY_LOCALE, ...FALLBACK_LOCALES],
    primaryLocale: PRIMARY_LOCALE,
    license: 'Game data (fan localization aid; ship names only)',
    fetchedAt: new Date().toISOString().slice(0, 10),
    names,
  };

  await mkdir('data/wows', { recursive: true });
  await writeFile(OUTPUT, JSON.stringify(output, null, 1) + '\n', 'utf8');
  console.log(`wrote ${OUTPUT} (${(Buffer.byteLength(JSON.stringify(output, null, 1)) / 1024).toFixed(1)} KiB)`);
}

function findGcDownload() {
  const candidates = [
    process.env.GC_DOWNLOAD,
    'gc-download',
    `${process.env.USERPROFILE}\\.cargo\\bin\\gc-download.exe`,
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      execFileSync(candidate, ['--help'], { stdio: 'pipe' });
      return candidate;
    } catch {
      /* try next */
    }
  }
  throw new Error(
    'gc-download not found. Install it with: cargo install gc-download --locked\n' +
      'Or pass an existing zh_sg global.mo with --mo FILE.',
  );
}

function runCommand(file, commandArgs) {
  return execFileSync(file, commandArgs, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 15 * 60 * 1000,
  });
}

function toBytes(buffer) {
  return buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
}

function hasCjk(value) {
  return /[\u3400-\u9fff]/.test(value ?? '');
}

/** A name counts as translated when it has a multi-character CJK word. */
function looksTranslated(value) {
  if (!hasCjk(value)) return false;
  return (value.match(/[\u3400-\u9fff]+/g) ?? []).some((run) => run.length >= 2);
}

/** Converts a Japanese name to Simplified Chinese and normalises ARP/AL prefixes. */
function japaneseNameToChinese(japanese) {
  return jpToCn(japanese)
    .replace(/\u30fb/g, '\u00b7')
    .replace(/^(ARP|AL|HSF|BA|HND|STAR)\s+/i, '$1')
    .trim();
}

function parseLocaleIndex(text) {
  const files = [];
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/(bin\/[^\s]+\/res\/texts\/[^\s]+\/LC_MESSAGES\/global\.mo)/);
    if (match) files.push(match[1]);
  }
  return files;
}

function chooseLocaleFile(files, buildId, locale) {
  const matching = files.filter((file) => file.includes(`/res/texts/${locale}/`));
  if (matching.length === 0) return null;
  const preferred = buildId ? matching.find((file) => file.includes(`/bin/${buildId}/`)) : null;
  if (preferred) return preferred;
  // Fall back to the file with the numerically highest build directory.
  matching.sort((a, b) => Number(a.match(/bin\/(\d+)\//)?.[1] ?? 0) - Number(b.match(/bin\/(\d+)\//)?.[1] ?? 0));
  return matching[matching.length - 1];
}

function extractShipNames(entries) {
  const names = {};
  for (const [key, value] of entries) {
    const match = key.match(SHIP_KEY_RE);
    if (!match) continue;
    const index = match[1].toLowerCase();
    if (!NATION_CODES.has(index.slice(1, 3).toUpperCase())) continue;
    const name = value.replace(/\u00a0/g, ' ').replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim();
    if (!name) continue;
    names[index] = name;
  }
  return names;
}

async function readCatalogueIds() {
  const path = '.development/catalog/gamemodels3d.json';
  if (!existsSync(path)) {
    console.warn(`note: ${path} not found, skipping coverage report (run fetch-catalog first)`);
    return null;
  }
  const catalogue = JSON.parse(await readFile(path, 'utf8'));
  const ids = Object.keys(catalogue.branches?.worldofwarships ?? {});
  return ids.length > 0 ? new Set(ids) : null;
}
