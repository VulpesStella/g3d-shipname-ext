// Scrapes the gamemodels3d.com vehicle catalogues used for coverage checks.
// Writes .development/catalog/gamemodels3d.json (development artifact, not
// committed).
//
// The catalogue is NOT needed at runtime: it only tells us which ship indexes
// currently exist on the site so `build-data` can report missing names.
//
// Run: node scripts/fetch-catalog.mjs
import { mkdir, writeFile } from 'node:fs/promises';

const BASE = 'https://gamemodels3d.com';
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36';
const LANGUAGES = ['en', 'zh-cn', 'ja'];
const TARGETS = [
  { branch: 'worldofwarships', test: false },
  { branch: 'worldofwarships', test: true },
  { branch: 'mirkorabley', test: false },
  { branch: 'mirkorabley', test: true },
  { branch: 'wows_china', test: false },
];
const NATIONS = [
  'commonwealth',
  'europe',
  'france',
  'germany',
  'uk',
  'italy',
  'japan',
  'netherlands',
  'pan_america',
  'pan_asia',
  'spain',
  'usa',
  'ussr',
  'events',
];
const CLASSES = ['destroyer', 'cruiser', 'battleship', 'aircarrier', 'submarine', 'auxiliary'];

const VEHICLE_RE =
  /<a class='button button_vehicle ([^']*)' href='([^']+)' title='([^']*)'>([\s\S]*?)<\/a>/g;

function decodeEntities(value) {
  return value
    .replace(/&#0*39;/g, "'")
    .replace(/&#0*34;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

function parseVehicles(html) {
  const vehicles = new Map();
  let match;
  VEHICLE_RE.lastIndex = 0;
  while ((match = VEHICLE_RE.exec(html))) {
    const idMatch = match[2].match(/\/vehicle\/([A-Za-z0-9_]+)\/?$/);
    if (!idMatch) continue;
    const id = idMatch[1];
    if (!vehicles.has(id)) {
      vehicles.set(id, {
        name: decodeEntities(match[3]),
        classes: match[1].trim().split(/\s+/).filter(Boolean),
      });
    }
  }
  return vehicles;
}

async function fetchText(url, attempt = 1) {
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en-US,en;q=0.9' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } catch (error) {
    if (attempt >= 4) throw error;
    await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
    return fetchText(url, attempt + 1);
  }
}

async function mapLimit(items, limit, callback) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: limit }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await callback(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

const branches = {};
for (const { branch } of TARGETS) branches[branch] = {};

const jobs = [];
for (const target of TARGETS) {
  for (const language of LANGUAGES) {
    for (const nation of NATIONS) jobs.push({ ...target, language, page: `nation/${nation}` });
    for (const classId of CLASSES) jobs.push({ ...target, language, page: `class/${classId}` });
  }
}

console.log(`fetching ${jobs.length} catalogue pages...`);
let pageCount = 0;
await mapLimit(jobs, 6, async (job) => {
  const url = `${BASE}/${job.language}/games/${job.branch}${job.test ? '/test' : ''}/${job.page}`;
  let html;
  try {
    html = await fetchText(url);
  } catch (error) {
    console.error(`FAIL ${url}: ${error.message}`);
    return;
  }
  pageCount += 1;
  for (const [id, vehicle] of parseVehicles(html)) {
    const entry = (branches[job.branch][id] ??= { en: null, siteZh: null, siteJa: null, classes: vehicle.classes, onTest: false });
    if (job.test) entry.onTest = true;
    if (job.language === 'en' && entry.en === null) entry.en = vehicle.name;
    if (job.language === 'zh-cn' && entry.siteZh === null) entry.siteZh = vehicle.name;
    if (job.language === 'ja' && entry.siteJa === null) entry.siteJa = vehicle.name;
    if (entry.classes.length === 0) entry.classes = vehicle.classes;
  }
  if (pageCount % 25 === 0) console.log(`  ${pageCount}/${jobs.length}`);
});

for (const [branch, entries] of Object.entries(branches)) {
  console.log(`${branch}: ${Object.keys(entries).length} vehicles`);
}

const output = {
  $schemaVersion: 1,
  source: 'https://gamemodels3d.com',
  fetchedAt: new Date().toISOString(),
  description:
    'Vehicle catalogue scrape (live and Public Test branches) used only for coverage checks; ids and names as shown by the site at fetch time.',
  branches,
};

await mkdir('.development/catalog', { recursive: true });
await writeFile('.development/catalog/gamemodels3d.json', JSON.stringify(output, null, 1), 'utf8');
console.log('wrote .development/catalog/gamemodels3d.json');
