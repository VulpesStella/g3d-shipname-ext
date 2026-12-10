// Downloads the LocalizedKorabli Mir Korabley localisations, both the live
// repositories and their Public Test counterparts, and merges them into
// data/lesta/<language>.json keyed by the game-internal ship index.
//
// Sources (CC BY-NC-SA 4.0 or used with the LocalizedKorabli author's
// permission; see NOTICE.md):
//   zh-CN  live: Korabli-LESTA-L10N            pt: Korabli-LESTA-L10N-PublicTest
//   zh-TW  live: Korabli-L10n-CHT              pt: Korabli-L10n-CHT-PublicTest
//   en     live: Korabli-LESTA-I18N            pt: Korabli-LESTA-I18N-PublicTest
//   de     live: Korabli-I18N-DE               pt: Korabli-I18n-DE-PT
//   es     live: Korabli-I18n-ES               pt: Korabli-I18n-ES-PT
//   ja     live: Korabli-I18N-JA               pt: Korabli-I18n-JA-PT
//
// The Public Test names take precedence when an index exists in both sources,
// because the PT client carries the newer localisation.
//
// Run: node scripts/fetch-lesta-l10n.mjs [language ...]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { extractShipNames, parsePo, parsePoHeader } from './lib/po.mjs';

const USER_AGENT = 'g3d-shipname-data-fetcher';

const LIVE_SOURCES = {
  'zh-CN': { repo: 'LocalizedKorabli/Korabli-LESTA-L10N', branch: 'main' },
  'zh-TW': { repo: 'LocalizedKorabli/Korabli-L10n-CHT', branch: 'main' },
  en: { repo: 'LocalizedKorabli/Korabli-LESTA-I18N', branch: 'main' },
  de: { repo: 'LocalizedKorabli/Korabli-I18N-DE', branch: 'main' },
  es: { repo: 'LocalizedKorabli/Korabli-I18n-ES', branch: 'main' },
  ja: { repo: 'LocalizedKorabli/Korabli-I18N-JA', branch: 'main' },
};

const PT_SOURCES = {
  'zh-CN': { repo: 'LocalizedKorabli/Korabli-LESTA-L10N-PublicTest', branch: 'Localizations' },
  'zh-TW': { repo: 'LocalizedKorabli/Korabli-L10n-CHT-PublicTest', branch: 'main' },
  en: { repo: 'LocalizedKorabli/Korabli-LESTA-I18N-PublicTest', branch: 'main' },
  de: { repo: 'LocalizedKorabli/Korabli-I18n-DE-PT', branch: 'main' },
  es: { repo: 'LocalizedKorabli/Korabli-I18n-ES-PT', branch: 'main' },
  ja: { repo: 'LocalizedKorabli/Korabli-I18n-JA-PT', branch: 'main' },
};

const requested = process.argv.slice(2);
const languages = requested.length > 0 ? requested : Object.keys(LIVE_SOURCES);
for (const language of languages) {
  if (!LIVE_SOURCES[language]) {
    console.error(`unknown language "${language}" (known: ${Object.keys(LIVE_SOURCES).join(', ')})`);
    process.exit(1);
  }
}

const catalogue = await readCatalogueIds();
let failures = 0;

for (const language of languages) {
  try {
    await fetchLanguage(language);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${language}: ${error.message}`);
  }
}

if (failures > 0) process.exitCode = 1;

// ---------------------------------------------------------------------------

async function fetchLanguage(language) {
  console.log(`\n== ${language} ==`);
  const live = await downloadSource(LIVE_SOURCES[language], `${language}/live`);
  const pt = await downloadSource(PT_SOURCES[language], `${language}/pt`);

  const names = { ...live.names };
  const added = [];
  const changed = [];
  for (const [id, name] of Object.entries(pt.names)) {
    if (!(id in names)) {
      names[id] = name;
      added.push(id);
    } else if (names[id] !== name) {
      names[id] = name;
      changed.push(id);
    }
  }

  const count = Object.keys(names).length;
  console.log(`  merged names: ${count} (+${added.length} from Public Test, ${changed.length} changed)`);
  if (added.length > 0) console.log(`  new: ${added.join(', ')}`);
  if (changed.length > 0) {
    console.log(`  changed: ${changed.map((id) => `${id}: ${live.names[id]} => ${names[id]}`).join(' | ')}`);
  }

  if (catalogue) {
    const missing = catalogue.filter((id) => !(id in names));
    console.log(
      `  catalogue coverage: ${catalogue.length - missing.length}/${catalogue.length}` +
        (missing.length ? ` (missing: ${missing.slice(0, 10).join(', ')}${missing.length > 10 ? ', ...' : ''})` : ''),
    );
    if (missing.length > 0) console.warn(`  WARN ${missing.length} catalogue ids have no ${language} name`);
  }

  const fetchedAt = new Date().toISOString().slice(0, 10);
  const output = {
    $schemaVersion: 1,
    source: live.source,
    sourceUrl: live.sourceUrl,
    language,
    version: live.version,
    gameVersion: live.gameVersion,
    ...(live.commit ? { commit: live.commit } : {}),
    license: live.license,
    fetchedAt,
    publicTest: {
      source: pt.source,
      sourceUrl: pt.sourceUrl,
      version: pt.version,
      gameVersion: pt.gameVersion,
      ...(pt.commit ? { commit: pt.commit } : {}),
      license: pt.license,
      fetchedAt,
      added,
      changed,
    },
    names,
  };

  await mkdir('data/lesta', { recursive: true });
  const path = `data/lesta/${language}.json`;
  await writeFile(path, JSON.stringify(output, null, 1) + '\n', 'utf8');
  console.log(`  wrote ${path} (${(Buffer.byteLength(JSON.stringify(output, null, 1)) / 1024).toFixed(1)} KiB)`);
}

async function downloadSource(source, rawDir) {
  const branch = source.branch ?? getDefaultBranch(source.repo) ?? 'main';
  const poPath = await findPoPath(source.repo, branch);
  if (!poPath) throw new Error(`${source.repo}: no global.po found`);

  const poText = await fetchText(`https://raw.githubusercontent.com/${source.repo}/${branch}/${poPath}`);
  const entries = parsePo(poText);
  const header = parsePoHeader(entries);
  const names = extractShipNames(entries);
  const count = Object.keys(names).length;
  if (count === 0) throw new Error(`${source.repo}: extracted 0 ship names`);

  const version = await fetchVersionInfo(source.repo, branch, poPath);
  const license = await fetchLicense(source.repo, branch);
  const commit = latestCommit(source.repo, branch);

  console.log(`  ${source.repo} @ ${branch}: ${count} names (${version.value ?? 'version unknown'})`);
  console.log(`  project: ${header['Project-Id-Version'] ?? 'unknown'}`);

  // Keep a copy of the raw download for offline debugging (gitignored).
  await mkdir(`.development/lesta-i18n/${rawDir}`, { recursive: true });
  await writeFile(`.development/lesta-i18n/${rawDir}/global.po`, poText, 'utf8');

  return {
    source: source.repo,
    sourceUrl: `https://github.com/${source.repo}`,
    version: version.value ?? commit,
    gameVersion: version.gameVersion ?? null,
    ...(commit ? { commit } : {}),
    license,
    names,
  };
}

// ---------------------------------------------------------------------------

function getDefaultBranch(repo) {
  try {
    const output = execFileSync('git', ['ls-remote', '--symref', `https://github.com/${repo}.git`, 'HEAD'], {
      encoding: 'utf8',
      timeout: 60_000,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const match = output.match(/^ref:\s+refs\/heads\/(\S+)\s+HEAD/m);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

async function fetchText(url) {
  const response = await fetchWithRetry(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.text();
}

/** Raw GitHub occasionally resets connections; retry transient failures. */
async function fetchWithRetry(url, init = {}, attempts = 4) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        headers: { 'User-Agent': USER_AGENT, ...(init.headers ?? {}) },
      });
      if (response.ok || response.status === 404) return response;
      if (response.status !== 429 && response.status < 500) return response;
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
  }
  throw new Error(`request failed for ${url}: ${lastError?.message ?? 'unknown error'}`);
}

async function findPoPath(repo, branch) {
  const candidates = ['Localizations/latest/global.po', 'Localizations/global.po', 'global.po'];
  for (const candidate of candidates) {
    const response = await fetchWithRetry(`https://raw.githubusercontent.com/${repo}/${branch}/${candidate}`, {
      method: 'HEAD',
    });
    if (response.ok) return candidate;
  }
  // Fall back to the GitHub API tree search (no-op in normal runs).
  const api = await fetchWithRetry(`https://api.github.com/repos/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!api.ok) return null;
  const tree = await api.json();
  const found = tree.tree.find((entry) => entry.type === 'blob' && /(^|\/)global\.po$/.test(entry.path));
  return found?.path ?? null;
}

async function fetchVersionInfo(repo, branch, poPath) {
  const versionPath = poPath.replace(/global\.po$/, 'version.info');
  try {
    const text = await fetchText(`https://raw.githubusercontent.com/${repo}/${branch}/${versionPath}`);
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    return { value: lines[0] ?? null, gameVersion: lines[1] ?? null };
  } catch {
    return { value: null, gameVersion: null };
  }
}

async function fetchLicense(repo, branch) {
  for (const file of ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING']) {
    try {
      const text = await fetchText(`https://raw.githubusercontent.com/${repo}/${branch}/${file}`);
      if (/Attribution-NonCommercial-ShareAlike 4\.0/i.test(text)) return 'CC BY-NC-SA 4.0';
      if (/GNU GENERAL PUBLIC LICENSE/i.test(text)) return 'GPL';
      if (/All Rights Reserved/i.test(text)) return 'All rights reserved';
      const firstLine = text.split(/\r?\n/).find((line) => line.trim());
      return firstLine?.trim().slice(0, 120) ?? 'unknown';
    } catch {
      /* try next candidate */
    }
  }
  return 'No license file in repository';
}

function latestCommit(repo, branch) {
  try {
    const output = execFileSync('git', ['ls-remote', `https://github.com/${repo}.git`, branch], {
      encoding: 'utf8',
      timeout: 60_000,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const match = output.match(/^([0-9a-f]{40})\s/m);
    if (match) return match[1].slice(0, 12);
  } catch {
    /* ignore */
  }
  return null;
}

async function readCatalogueIds() {
  const path = '.development/catalog/gamemodels3d.json';
  if (!existsSync(path)) {
    console.warn(`note: ${path} not found, skipping coverage report (run fetch-catalog first)`);
    return null;
  }
  try {
    const json = JSON.parse(await readFile(path, 'utf8'));
    return Object.keys(json.branches?.mirkorabley ?? {});
  } catch (error) {
    console.warn(`note: cannot read catalogue: ${error.message}`);
    return null;
  }
}
