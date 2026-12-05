// Builds the userscript and the unpacked Chrome extension into dist/.
//
// Run: node scripts/build.mjs
import { build } from 'esbuild';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const version = pkg.version;

if (!existsSync('src/generated/names.ts')) {
  console.error('src/generated/names.ts is missing - run `node scripts/build-data.mjs` first.');
  process.exit(1);
}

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
const userscriptBanner = `// ==UserScript==
// @name         GameModels3D 舰名本地化
// @name:en      GameModels3D Ship Name Localization
// @namespace    g3d-wows-zh
// @version      ${version}
// @description  修正 gamemodels3d.com 上 World of Warships / Mir Korabley 分支的舰名，使用游戏客户端本地化译名（简体中文、繁体中文、英语、德语、西班牙语、日语）。
// @description:en  Fixes ship names on gamemodels3d.com for the World of Warships / Mir Korabley branches using game client localizations.
// @author       g3d-wows-zh contributors
// @license      CC BY-NC-SA 4.0
// @match        https://gamemodels3d.com/*
// @match        https://www.gamemodels3d.com/*
// @run-at       document-start
// @grant        none
// @noframes
// ==/UserScript==
`;

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });

await build({
  ...common,
  entryPoints: ['src/entry/userscript.ts'],
  outfile: 'dist/g3d-wows-zh.user.js',
  banner: { js: userscriptBanner },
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
  name: 'GameModels3D 舰名本地化',
  short_name: 'g3d 舰名',
  version,
  description:
    '修正 gamemodels3d.com 上 World of Warships / Mir Korabley 分支的舰名，使用游戏客户端的官方本地化译名。',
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

console.log(`\nbuilt:
  dist/g3d-wows-zh.user.js
  ${extensionDirectory}/ (unpacked Chrome extension)`);
