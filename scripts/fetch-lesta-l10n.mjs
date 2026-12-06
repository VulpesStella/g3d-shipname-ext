// Downloads the LocalizedKorabli Mir Korabley localisations and extracts ship
// names keyed by the game-internal ship index. Writes data/lesta/<language>.json.
//
// Sources (CC BY-NC-SA 4.0, see NOTICE.md):
//   zh-CN  LocalizedKorabli/Korabli-LESTA-L10N
//   zh-TW  LocalizedKorabli/Korabli-L10n-CHT
//   en     LocalizedKorabli/Korabli-LESTA-I18N
//   de     LocalizedKorabli/Korabli-I18N-DE
//   es     LocalizedKorabli/Korabli-I18n-ES
//   ja     LocalizedKorabli/Korabli-I18n-JA
//
// Run: node scripts/fetch-lesta-l10n.mjs [language ...]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { extractShipNames, parsePo, parsePoHeader } from './lib/po.mjs';

const GITHUB_API = 'https://api.github.com';
const USER_AGENT = 'g3d-shipname-data-fetcher';

const SOURCES = {
  'zh-CN': { repo: 'LocalizedKorabli/Korabli-LESTA-L10N', branch: 'main' },
  'zh-TW': { repo: 'LocalizedKorabli/Korabli-L10n-CHT', branch: 'main' },
  en: { repo: 'LocalizedKorabli/Korabli-LESTA-I18N', branch: 'main' },
  de: { repo: 'LocalizedKorabli/Korabli-I18N-DE', branch: 'main' },
  es: { repo: 'LocalizedKorabli/Korabli-I18n-ES', branch: 'main' },
  ja: { repo: 'LocalizedKorabli/Korabli-I18N-JA', branch: 'main' },
};

const requested = process.argv.slice(2);
const languages = requested.length > 0 ? requested : Object.keys(SOURCES);
for (const language of languages) {
  if (!SOURCES[language]) {
    console.error(`unknown language "${language}" (known: ${Object.keys(SOURCES).join(', ')})`);
    process.exit(1);
  }
}

const catalogue = await readCatalogueIds();
let failures = 0;

for (const language of languages) {
  try {
    await fetchLanguage(language, SOURCES[language]);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${language}: ${error.message}`);
  }
}

if (failures > 0) process.exitCode = 1;

// ---------------------------------------------------------------------------

async function fetchLanguage(language, source) {
  console.log(`\n== ${language} (${source.repo}) ==`);
  let repoInfo = {};
  try {
    repoInfo = await githubJson(`/repos/${source.repo}`);
  } catch (error) {
    console.warn(`  note: GitHub API unavailable (${error.message}); assuming default branch main`);
  }
  const branch = source.branch ?? repoInfo.default_branch ?? 'main';

  const poPath = await findPoPath(source.repo, branch);
  if (!poPath) throw new Error('no global.po found in repository');
  console.log(`  file: ${poPath} @ ${branch}`);

  const poText = await fetchText(`https://raw.githubusercontent.com/${source.repo}/${branch}/${poPath}`);
  const entries = parsePo(poText);
  const header = parsePoHeader(entries);
  const names = extractShipNames(entries);
  const count = Object.keys(names).length;
  if (count === 0) throw new Error('extracted 0 ship names');

  const version = await fetchVersionInfo(source.repo, branch, poPath);
  const license = await fetchLicense(source.repo, branch);
  const commit = await latestCommit(source.repo, branch);

  if (catalogue) {
    const missing = catalogue.filter((id) => !(id in names));
    console.log(
      `  names: ${count}; catalogue coverage: ${catalogue.length - missing.length}/${catalogue.length}` +
        (missing.length ? ` (missing: ${missing.slice(0, 10).join(', ')}${missing.length > 10 ? ', ...' : ''})` : ''),
    );
    if (missing.length > 0) console.warn(`  WARN ${missing.length} catalogue ids have no ${language} name`);
  } else {
    console.log(`  names: ${count}`);
  }

  const output = {
    $schemaVersion: 1,
    source: source.repo,
    sourceUrl: `https://github.com/${source.repo}`,
    language,
    version: version.value ?? commit,
    gameVersion: version.gameVersion ?? null,
    ...(commit ? { commit } : {}),
    license,
    fetchedAt: new Date().toISOString().slice(0, 10),
    names,
  };

  await mkdir('data/lesta', { recursive: true });
  const path = `data/lesta/${language}.json`;
  await writeFile(path, JSON.stringify(output, null, 1) + '\n', 'utf8');
  console.log(`  wrote ${path} (${(Buffer.byteLength(JSON.stringify(output, null, 1)) / 1024).toFixed(1)} KiB)`);

  // Keep a copy of the raw download for offline debugging (gitignored).
  await mkdir(`.development/lesta-i18n/${language}`, { recursive: true });
  await writeFile(`.development/lesta-i18n/${language}/global.po`, poText, 'utf8');
  console.log(`  project: ${header['Project-Id-Version'] ?? 'unknown'}`);
}

// ---------------------------------------------------------------------------

async function githubJson(path) {
  return fetchJson(`${GITHUB_API}${path}`);
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/vnd.github+json' },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.json();
}

async function fetchText(url) {
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.text();
}

async function findPoPath(repo, branch) {
  const candidates = ['Localizations/latest/global.po', 'Localizations/global.po', 'global.po'];
  for (const candidate of candidates) {
    const response = await fetch(
      `https://raw.githubusercontent.com/${repo}/${branch}/${candidate}`,
      { method: 'HEAD', headers: { 'User-Agent': USER_AGENT } },
    );
    if (response.ok) return candidate;
  }
  // Fall back to a recursive tree search.
  const tree = await githubJson(`/repos/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
  const found = tree.tree.find((entry) => entry.type === 'blob' && /(^|\/)global\.po$/.test(entry.path));
  return found?.path ?? null;
}

async function fetchVersionInfo(repo, branch, poPath) {
  const versionPath = poPath.replace(/global\.po$/, 'version.info');
  try {
    const text = await fetchText(
      `https://raw.githubusercontent.com/${repo}/${branch}/${versionPath}`,
    );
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

async function latestCommit(repo, branch) {
  // git ls-remote avoids GitHub API rate limits (the API is only 60 req/hour
  // unauthenticated and we already use it for repository metadata).
  try {
    const output = execFileSync('git', ['ls-remote', `https://github.com/${repo}.git`, branch], {
      encoding: 'utf8',
      timeout: 60_000,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const match = output.match(/^([0-9a-f]{40})\s/m);
    if (match) return match[1].slice(0, 12);
  } catch {
    /* fall back to the API below */
  }
  try {
    const commits = await githubJson(`/repos/${repo}/commits?sha=${encodeURIComponent(branch)}&per_page=1`);
    return commits[0]?.sha?.slice(0, 12) ?? null;
  } catch {
    return null;
  }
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
