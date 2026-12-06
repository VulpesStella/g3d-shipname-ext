// Builds the userscript and the unpacked Chrome extension into dist/.
//
// Product names and descriptions are localised from src/extension/_locales/:
// the Chrome extension uses __MSG_* placeholders, the userscript uses the
// Greasemonkey @name:xx / @description:xx metadata keys.
//
// Run: node scripts/build.mjs
import { build } from 'esbuild';
import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const version = pkg.version;

if (!existsSync('src/generated/names.ts')) {
  console.error('src/generated/names.ts is missing - run `node scripts/build-data.mjs` first.');
  process.exit(1);
}

// Chrome locale codes and the matching Greasy Fork metadata locale codes.
const LOCALES = [
  ['en', 'en'],
  ['zh_CN', 'zh-CN'],
  ['ja', 'ja'],
  ['de', 'de'],
  ['es', 'es'],
];

const messages = await loadLocales();
const baseMessages = messages.en;

function message(locale, key) {
  const value = messages[locale]?.[key]?.message;
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`src/extension/_locales/${locale}/messages.json is missing "${key}"`);
  }
  return value;
}

validateMessages();

const define = { __PLUGIN_VERSION__: JSON.stringify(version) };

const common = {
  bundle: true,
  format: 'iife',
  target: ['chrome111', 'firefox115'],
  charset: 'utf8',
  legalComments: 'none',
  logLevel: 'info',
  define,
};

// ---------------------------------------------------------------------------
// Userscript
// ---------------------------------------------------------------------------
const banner = ['// ==UserScript=='];
const meta = (key, value) => banner.push(`// ${key}${' '.repeat(Math.max(1, 14 - key.length))}${value}`);
meta('@name', baseMessages.extensionName.message);
for (const [chromeLocale, scriptLocale] of LOCALES) {
  if (chromeLocale === 'en') continue;
  meta(`@name:${scriptLocale}`, message(chromeLocale, 'extensionName'));
}
meta('@namespace', 'g3d-wows-zh');
meta('@version', version);
meta('@description', baseMessages.extensionDescription.message);
for (const [chromeLocale, scriptLocale] of LOCALES) {
  if (chromeLocale === 'en') continue;
  meta(`@description:${scriptLocale}`, message(chromeLocale, 'extensionDescription'));
}
meta('@author', 'g3d-wows-zh contributors');
meta('@license', 'CC BY-NC-SA 4.0');
meta('@match', 'https://gamemodels3d.com/*');
meta('@match', 'https://www.gamemodels3d.com/*');
meta('@run-at', 'document-start');
meta('@grant', 'none');
banner.push('// @noframes');
banner.push('// ==/UserScript==', '');

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });

await build({
  ...common,
  entryPoints: ['src/entry/userscript.ts'],
  outfile: 'dist/g3d-wows-zh.user.js',
  banner: { js: banner.join('\n') },
});

// ---------------------------------------------------------------------------
// Chrome extension (MV3, MAIN world so the viewer state can be patched)
// ---------------------------------------------------------------------------
const extensionDirectory = 'dist/extension';
await mkdir(extensionDirectory, { recursive: true });
await build({
  ...common,
  entryPoints: ['src/entry/extension.ts'],
  outfile: `${extensionDirectory}/content.js`,
});

const manifest = {
  manifest_version: 3,
  default_locale: 'en',
  name: '__MSG_extensionName__',
  short_name: '__MSG_extensionShortName__',
  version,
  description: '__MSG_extensionDescription__',
  minimum_chrome_version: '111',
  icons: {
    '16': 'icons/icon16.png',
    '32': 'icons/icon32.png',
    '48': 'icons/icon48.png',
    '128': 'icons/icon128.png',
  },
  content_scripts: [
    {
      matches: ['https://gamemodels3d.com/*', 'https://www.gamemodels3d.com/*'],
      js: ['content.js'],
      run_at: 'document_start',
      world: 'MAIN',
    },
  ],
};

await writeFile(`${extensionDirectory}/manifest.json`, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
await mkdir(`${extensionDirectory}/icons`, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  await copyFile(`assets/icons/icon${size}.png`, `${extensionDirectory}/icons/icon${size}.png`);
}
await cp('src/extension/_locales', `${extensionDirectory}/_locales`, { recursive: true });

console.log(`\nbuilt:
  dist/g3d-wows-zh.user.js
  ${extensionDirectory}/ (unpacked Chrome extension)`);

// ---------------------------------------------------------------------------

async function loadLocales() {
  const result = {};
  for (const [chromeLocale] of LOCALES) {
    const path = `src/extension/_locales/${chromeLocale}/messages.json`;
    result[chromeLocale] = JSON.parse(await readFile(path, 'utf8'));
  }
  return result;
}

/** Fails the build instead of shipping a package the store would reject. */
function validateMessages() {
  for (const [chromeLocale] of LOCALES) {
    const name = message(chromeLocale, 'extensionName');
    const shortName = message(chromeLocale, 'extensionShortName');
    const description = message(chromeLocale, 'extensionDescription');
    if (name.length > 75) throw new Error(`${chromeLocale}: extension name exceeds 75 characters`);
    // Chrome recommends at most 12 characters for short_name but accepts more;
    // only warn so the English "g3d ship names" can be used.
    if (shortName.length > 12) {
      console.warn(`warning: ${chromeLocale}: short name is ${shortName.length} characters (Chrome recommends 12)`);
    }
    if (description.length > 132) {
      throw new Error(`${chromeLocale}: description exceeds 132 characters (${description.length})`);
    }
  }
}
