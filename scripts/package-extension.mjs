// Zips dist/extension/ into a package the Chrome Web Store accepts.
//
// Usage: node scripts/package-extension.mjs [output.zip]
import { createWriteStream } from 'node:fs';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { ZipArchive } from 'archiver';

const source = 'dist/extension';
const target = process.argv[2] ?? 'dist/g3d-shipname-extension.zip';

if (!existsSync(`${source}/manifest.json`)) {
  console.error(`${source}/manifest.json not found - run \`pnpm build\` first.`);
  process.exit(1);
}

await mkdir(dirname(target), { recursive: true });

const output = createWriteStream(target);
const archive = new ZipArchive({ zlib: { level: 9 } });
const completed = new Promise((resolve, reject) => {
  output.on('close', resolve);
  archive.on('error', reject);
  archive.on('warning', (error) => {
    if (error.code === 'ENOENT') console.warn(error.message);
    else reject(error);
  });
});

archive.pipe(output);
// false: put manifest.json at the archive root, as the store expects.
archive.directory(source, false);
await archive.finalize();
await completed;

const manifest = JSON.parse(await readFile(`${source}/manifest.json`, 'utf8'));
console.log(`wrote ${target} (${(archive.pointer() / 1024).toFixed(1)} KiB, version ${manifest.version})`);
