// Downloads the official World of Warships (WGC) locale package and extracts
// the Singapore Simplified Chinese (`zh_sg`) ship names. Writes
// data/wows/zh-CN.json.
//
// The regular WGC `zh` locale contains the CN-server harmonised names that
// gamemodels3d already shows, so it is deliberately NOT used.
//
// Requires the Rust toolchain and:
//   cargo install gc-download --locked
//
// Usage:
//   node scripts/fetch-wows-locale.mjs            # download + extract + write
//   node scripts/fetch-wows-locale.mjs --mo FILE  # parse an existing global.mo
//   node scripts/fetch-wows-locale.mjs --list-locales
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { parseMo } from './lib/mo.mjs';

const GAME = 'WOWS.WW.PRODUCTION';
const TARGET_LOCALE = 'zh_sg';
const DOWNLOAD_DIR = '.development/wows-locale';
const OUTPUT = 'data/wows/zh-CN.json';

// Ship keys are IDS_ + 7-8 character ship index, e.g. IDS_PJSB018. The nation
// code check rejects battle-mode keys such as IDS_PCVE004.
const SHIP_KEY_RE = /^IDS_(P[A-Z]{3}\d{3,4})$/;
const NATION_CODES = new Set(['AS', 'BS', 'FS', 'GS', 'HS', 'IS', 'JS', 'RS', 'SS', 'US', 'VS', 'WS', 'XS', 'ZS']);

const args = process.argv.slice(2);
const moArgumentIndex = args.indexOf('--mo');
const explicitMo = moArgumentIndex >= 0 ? args[moArgumentIndex + 1] : null;
const listLocales = args.includes('--list-locales');

await main();

async function main() {
  let moBytes;
  let gameVersion = null;
  let buildId = null;
  let localeFiles = [];

  if (explicitMo) {
    moBytes = await readFile(explicitMo);
    console.log(`using ${explicitMo}`);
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
    buildId = gameVersion?.split('.').pop() ?? null;
    console.log(`game version: ${gameVersion ?? 'unknown'}`);

    const index = runCommand(gcDownload, ['-b', 'wgc', 'extract', GAME, 'locale', '--list']);
    localeFiles = parseLocaleIndex(index);
    console.log(`locale package contains ${localeFiles.length} files (${localeFiles.filter((f) => f.endsWith('global.mo')).length} global.mo)`);
    if (listLocales) {
      for (const file of localeFiles.filter((f) => f.endsWith('global.mo'))) console.log(`  ${file}`);
      return;
    }

    const moPath = chooseLocaleFile(localeFiles, buildId);
    console.log(`extracting ${moPath}`);
    await mkdir(DOWNLOAD_DIR, { recursive: true });
    runCommand(gcDownload, [
      '-b',
      'wgc',
      'extract',
      GAME,
      'locale',
      moPath,
      '-d',
      DOWNLOAD_DIR,
    ]);
    const extracted = `${DOWNLOAD_DIR}/${moPath}`.replace(/\\/g, '/');
    if (!existsSync(extracted)) throw new Error(`expected extracted file at ${extracted}`);
    moBytes = await readFile(extracted);
  }

  if (listLocales) {
    console.log(localeFiles.filter((file) => file.endsWith('global.mo')).join('\n'));
    return;
  }

  const entries = parseMo(moBytes instanceof Buffer ? new Uint8Array(moBytes) : moBytes);
  console.log(`parsed ${entries.size} gettext entries`);

  const allNames = extractShipNames(entries);
  const allCount = Object.keys(allNames).length;

  const catalogueIds = await readCatalogueIds();
  const names = {};
  let filteredOut = 0;
  for (const [id, name] of Object.entries(allNames)) {
    if (catalogueIds && !catalogueIds.has(id)) {
      filteredOut += 1;
      continue;
    }
    names[id] = name;
  }
  const count = Object.keys(names).length;
  console.log(`ship names: ${allCount} total, ${count} written` + (filteredOut ? ` (${filteredOut} not in the g3d catalogue)` : ''));

  // --- Sanity checks: proper names, not the harmonised CN-server ones. ------
  const sampleExpectations = [
    ['pjsb018', ['大和']],
    ['pjsd012', ['岛风']],
    ['pjsd598', ['朝潮B']],
    ['pzsd104', ['沈阳']],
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
    locale: TARGET_LOCALE,
    license: 'Game data (fan localization aid; ship names only)',
    fetchedAt: new Date().toISOString().slice(0, 10),
    names,
  };

  await mkdir('data/wows', { recursive: true });
  await writeFile(OUTPUT, JSON.stringify(output, null, 1) + '\n', 'utf8');
  console.log(`wrote ${OUTPUT} (${(Buffer.byteLength(JSON.stringify(output, null, 1)) / 1024).toFixed(1)} KiB)`);
}

function findGcDownload() {
  const candidates = [process.env.GC_DOWNLOAD, 'gc-download', `${process.env.USERPROFILE}\\.cargo\\bin\\gc-download.exe`].filter(Boolean);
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
      'Or pass an existing global.mo with --mo FILE.',
  );
}

function runCommand(file, args) {
  return execFileSync(file, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 15 * 60 * 1000 });
}

function parseLocaleIndex(text) {
  const files = [];
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/(bin\/[^\s]+\/res\/texts\/[^\s]+\/LC_MESSAGES\/global\.mo)/);
    if (match) files.push(match[1]);
  }
  return files;
}

function chooseLocaleFile(files, buildId) {
  const matching = files.filter((file) => file.includes(`/res/texts/${TARGET_LOCALE}/`));
  if (matching.length === 0) {
    throw new Error(`no ${TARGET_LOCALE} global.mo in the locale package`);
  }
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
  const path = 'data/catalog/gamemodels3d.json';
  if (!existsSync(path)) {
    console.warn(`note: ${path} not found; keeping every ship name from the locale`);
    return null;
  }
  const catalogue = JSON.parse(await readFile(path, 'utf8'));
  const ids = Object.keys(catalogue.branches?.worldofwarships ?? {});
  return ids.length > 0 ? new Set(ids) : null;
}
