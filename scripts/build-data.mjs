// Builds the runtime ship-name bundle (src/generated/names.ts) from the
// committed localisation snapshots in data/.
//
// Data sources
//  - data/wows/zh-CN.json : official WGC "zh_sg" (Singapore Simplified Chinese)
//    ship names. The regular WGC "zh" locale mirrors the CN-server names that
//    gamemodels3d already shows, so it is not used.
//  - data/lesta/<lang>.json : LocalizedKorabli Mir Korabley localisations keyed
//    by the Lesta ship index that gamemodels3d uses on its Mir Korabley branch.
//
// Run: node scripts/build-data.mjs
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';
import * as OpenCC from 'opencc-js';

const WOWS_LANGUAGES = ['zh-CN'];
const LESTA_LANGUAGES = ['zh-CN', 'zh-TW', 'en', 'de', 'es', 'ja'];

/** gamemodels3d sorts the Japanese (js) and Pan-Asian (zs) ships into these id prefixes. */
const WOWS_FIXED_PREFIX = /^pj|^pz/;

/**
 * Japanese submarine designations stay latin in the official Chinese
 * localisation and in the community; do not convert them to 伊56.
 */
const JP_LATIN_NAMES = {
  pjss518: 'I-56',
  pjss720: "I-56 '44",
  pjsx701: 'ARP I-401',
  pjsx702: 'ARP I-401',
};

const OUTPUT = 'src/generated/names.ts';
const jpToCn = OpenCC.Converter({ from: 'jp', to: 'cn' });

const problems = [];
const warnings = [];

function problem(message) {
  problems.push(message);
  console.error(`ERROR ${message}`);
}

function warn(message) {
  warnings.push(message);
  console.warn(`WARN  ${message}`);
}

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    problem(`cannot read ${path}: ${error.message}`);
    return null;
  }
}

function hasCjk(value) {
  return /[\u3400-\u9fff]/.test(value ?? '');
}

const CJK_RUN_RE = /[\u3400-\u9fff]+/g;

/** A name counts as "already translated" when it has a multi-character CJK word. */
function looksTranslated(value) {
  if (!hasCjk(value)) return false;
  const runs = (value ?? '').match(CJK_RUN_RE) ?? [];
  return runs.some((run) => run.length >= 2);
}

function sanitiseNames(raw, source) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    problem(`${source}: "names" is not an object`);
    return {};
  }
  const result = {};
  for (const [id, value] of Object.entries(raw)) {
    if (typeof value !== 'string') {
      warn(`${source}: ${id} is not a string, skipped`);
      continue;
    }
    const name = value.replace(/\u00a0/g, ' ').replace(/[\u200e\u200f\u202a-\u202e]/g, '').trim();
    if (!name) {
      warn(`${source}: empty name for ${id}`);
      continue;
    }
    if (name.length > 60) {
      warn(`${source}: suspiciously long name for ${id}: ${name.slice(0, 40)}...`);
    }
    if (name.includes('\ufffd')) {
      problem(`${source}: mojibake in name for ${id}`);
      continue;
    }
    result[id] = name;
  }
  return result;
}

/** Converts a Japanese name to Simplified Chinese and normalises ARP/AL prefixes. */
function japaneseNameToChinese(japanese) {
  const converted = jpToCn(japanese)
    .replace(/\u30fb/g, '\u00b7')
    .replace(/^(ARP|AL|HSF|BA|HND|STAR)\s+/i, '$1')
    .trim();
  return converted;
}

// ---------------------------------------------------------------------------
// Load snapshots
// ---------------------------------------------------------------------------
async function loadJson(folder, language) {
  const path = `data/${folder}/${language}.json`;
  const json = await readJson(path);
  if (!json) return null;
  const names = sanitiseNames(json.names, path);
  const count = Object.keys(names).length;
  if (count === 0) problem(`${path}: no ship names`);
  console.log(
    `- ${folder}/${language}: ${count} names` +
      (json.gameVersion ? ` (game ${json.gameVersion})` : '') +
      (json.version ? ` (l10n ${json.version})` : ''),
  );
  return { ...json, names };
}

console.log('loading ship-name snapshots...');
const wowsSource = await loadJson('wows', 'zh-CN');
const lestaData = {};
for (const language of LESTA_LANGUAGES) {
  lestaData[language] = await loadJson('lesta', language);
  if (!lestaData[language]) problem(`missing Mir Korabley data for language ${language}`);
}

// ---------------------------------------------------------------------------
// Optional catalogue (gamemodels3d scrape) used for coverage + sanity checks.
// ---------------------------------------------------------------------------
const cataloguePath = 'data/catalog/gamemodels3d.json';
const catalogue = existsSync(cataloguePath) ? await readJson(cataloguePath) : null;
if (!catalogue) {
  console.log('note: data/catalog/gamemodels3d.json not found, skipping coverage checks');
}
const wowsCatalogue = catalogue?.branches?.worldofwarships ?? null;

// ---------------------------------------------------------------------------
// World of Warships: fix the CN-server harmonised Japanese / Pan-Asian names.
// Other ships keep the site's own (CN-client) names because only those two
// groups are systematically wrong.
// ---------------------------------------------------------------------------
const wowsNames = {};
if (wowsSource) {
  for (const [id, zhSgName] of Object.entries(wowsSource.names)) {
    if (!WOWS_FIXED_PREFIX.test(id)) continue;
    const siteName = wowsCatalogue?.[id]?.siteZh ?? null;
    const siteJapanese = wowsCatalogue?.[id]?.siteJa ?? null;

    let name = null;
    if (JP_LATIN_NAMES[id]) {
      name = JP_LATIN_NAMES[id];
    } else if (hasCjk(zhSgName)) {
      // The official SG Simplified Chinese locale has a proper translation.
      name = zhSgName;
    } else if (siteJapanese && hasCjk(siteJapanese)) {
      // Collab/ARP ships are left untranslated in zh_sg; the Japanese name is
      // the best source (e.g. ARP Kongō -> ARP 金刚).
      name = japaneseNameToChinese(siteJapanese);
    } else if (looksTranslated(siteName)) {
      // Event ships such as Ignis Purgatio keep their hand-translated CN name.
      name = siteName;
    } else if (siteName) {
      // Official code names such as ARP I-401 or I-56.
      name = siteName;
    } else {
      warn(`no proper name found for ${id} (${zhSgName}); keeping site name`);
      name = zhSgName;
    }
    wowsNames[id] = name;
  }
  const fixedCount = Object.keys(wowsNames).length;
  console.log(`- worldofwarships/zh-CN (Japan + Pan-Asia fixes): ${fixedCount} names`);
}

const names = {
  worldofwarships: {},
  mirkorabley: {},
};
if (Object.keys(wowsNames).length > 0) names.worldofwarships['zh-CN'] = wowsNames;
for (const [language, data] of Object.entries(lestaData)) {
  if (data) names.mirkorabley[language] = data.names;
}

// ---------------------------------------------------------------------------
// Sanity checks. The whole point of the project is to replace CN-server
// harmonised names with proper ones, so a couple of known names are asserted.
// ---------------------------------------------------------------------------
const samples = [
  ['worldofwarships', 'zh-CN', 'pjsb018', ['大和']],
  ['worldofwarships', 'zh-CN', 'pjsd012', ['岛风']],
  ['worldofwarships', 'zh-CN', 'pzsd104', ['沈阳']],
  ['worldofwarships', 'zh-CN', 'pjsd728', ['时雨']],
  ['mirkorabley', 'zh-CN', 'pjsb018', ['大和']],
  ['mirkorabley', 'en', 'pjsb018', ['Yamato']],
  ['mirkorabley', 'ja', 'pjsb018', ['大和']],
  ['mirkorabley', 'zh-CN', 'pjsb910', ['HND雷兽']],
];

for (const [branch, language, id, expected] of samples) {
  const actual = names[branch]?.[language]?.[id];
  const ok = expected.some((value) => actual === value || actual?.includes(value));
  if (!ok) problem(`sanity check failed: ${branch}/${language}/${id} = ${JSON.stringify(actual)}`);
}

if (wowsCatalogue) {
  for (const language of WOWS_LANGUAGES) {
    const map = names.worldofwarships[language] ?? {};
    const harmonised = [];
    for (const [id, value] of Object.entries(map)) {
      const siteName = wowsCatalogue[id]?.siteZh;
      if (typeof siteName === 'string' && /^[\u3400-\u9fff]$/.test(siteName) && value === siteName) {
        harmonised.push(`${id}=${value}`);
      }
    }
    if (harmonised.length > 0) {
      warn(`World of Warships ${language} names still equal CN-server harmonised names: ${harmonised.slice(0, 15).join(', ')}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Coverage report.
// ---------------------------------------------------------------------------
const COVERAGE = [
  { branch: 'worldofwarships', dataBranch: 'worldofwarships', onlyFixedPrefixes: true },
  { branch: 'mirkorabley', dataBranch: 'mirkorabley', onlyFixedPrefixes: false },
  { branch: 'wows_china', dataBranch: 'worldofwarships', onlyFixedPrefixes: true },
];
if (catalogue?.branches) {
  for (const { branch, dataBranch, onlyFixedPrefixes } of COVERAGE) {
    const catalogueIds = Object.keys(catalogue.branches[branch] ?? {}).filter(
      (id) => !onlyFixedPrefixes || WOWS_FIXED_PREFIX.test(id),
    );
    if (catalogueIds.length === 0) continue;
    for (const [language, map] of Object.entries(names[dataBranch] ?? {})) {
      const missing = catalogueIds.filter((id) => !(id in map));
      console.log(
        `  coverage ${branch}/${language}: ${catalogueIds.length - missing.length}/${catalogueIds.length}` +
          (missing.length ? ` (missing: ${missing.slice(0, 12).join(', ')}${missing.length > 12 ? ', ...' : ''})` : ''),
      );
      if (missing.length > 0) warn(`${branch}/${language}: ${missing.length} catalogue ids without a name`);
    }
  }
}

// ---------------------------------------------------------------------------
// Emit the runtime bundle. A JSON.parse of a string literal keeps `tsc` fast:
// the generated file is large but TypeScript only sees a string.
// ---------------------------------------------------------------------------
const literal = JSON.stringify(JSON.stringify(names));
const output = `// AUTO-GENERATED by scripts/build-data.mjs - do not edit.
// Ship names from game client localisations; see NOTICE.md for attribution.
import type { NamesBundle } from '../core/types';

const RAW: string = ${literal};

export const NAMES: NamesBundle = JSON.parse(RAW) as NamesBundle;
`;

if (problems.length > 0) {
  console.error(`\nbuild-data failed with ${problems.length} error(s); ${OUTPUT} not written.`);
  process.exitCode = 1;
} else {
  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, output, 'utf8');
  const bytes = Buffer.byteLength(output);
  console.log(`\nwrote ${OUTPUT} (${(bytes / 1024).toFixed(1)} KiB)`);
  const counts = Object.fromEntries(
    Object.entries(names).map(([branch, languages]) => [
      branch,
      Object.fromEntries(Object.entries(languages).map(([language, map]) => [language, Object.keys(map).length])),
    ]),
  );
  console.log(JSON.stringify(counts, null, 2));
  if (warnings.length > 0) console.log(`\n${warnings.length} warning(s).`);
}

await mkdir('.development/data', { recursive: true });
await writeFile(
  '.development/data/build-meta.json',
  JSON.stringify({ builtAt: new Date().toISOString(), warnings, problems }, null, 1),
  'utf8',
);
