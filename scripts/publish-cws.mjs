// Uploads a packaged extension to the Chrome Web Store and submits it for
// review (API v2). Intended for CI, but works locally with the same env vars.
//
// Required environment variables:
//   CWS_SERVICE_ACCOUNT_JSON  service account credentials JSON (or CWS_SERVICE_ACCOUNT_FILE)
//   CWS_PUBLISHER_ID          publisher id from the Chrome Web Store dashboard
//   CWS_ITEM_ID               extension id (32 chars)
//
// Optional:
//   CWS_PUBLISH_TYPE          DEFAULT_PUBLISH (default) or STAGED_PUBLISH
//   CWS_SKIP_REVIEW           "true" to ask the API to skip review when eligible
//   CWS_BLOCK_ON_WARNINGS     "true" to fail on publish warnings
//   CWS_EXPECTED_VERSION      fail when dist/extension/manifest.json has another version
//   CWS_SERVICE_ACCOUNT_FILE  path to the service account JSON instead of inline JSON
//
// Usage:
//   node scripts/publish-cws.mjs [--zip PATH] [--publish-type TYPE] [--skip-review] [--dry-run]
//
// Prerequisites (see docs/RELEASE.md):
//  - The item must already exist in the Chrome Web Store: the API cannot create items.
//  - A service account must be added to the publisher account in the developer dashboard.
//  - A Google Cloud project with the Chrome Web Store API enabled issues the token.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createSign } from 'node:crypto';

const STORE_BASE = 'https://chromewebstore.googleapis.com';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/chromewebstore';
const DEFAULT_ZIP = 'dist/g3d-shipname-extension.zip';
const PUBLISH_TYPES = new Set(['DEFAULT_PUBLISH', 'STAGED_PUBLISH']);

const options = parseArgs(process.argv.slice(2));
const dryRun = options['dry-run'] === true;
const zipPath = options.zip ?? process.env.CWS_ZIP ?? DEFAULT_ZIP;
const publishType = options['publish-type'] ?? process.env.CWS_PUBLISH_TYPE ?? 'DEFAULT_PUBLISH';
const skipReview = options['skip-review'] === true || process.env.CWS_SKIP_REVIEW === 'true';
const blockOnWarnings = process.env.CWS_BLOCK_ON_WARNINGS === 'true';

if (!PUBLISH_TYPES.has(publishType)) {
  fail(`CWS_PUBLISH_TYPE must be one of ${[...PUBLISH_TYPES].join(', ')}, got "${publishType}"`);
}
if (!existsSync(zipPath)) {
  fail(`${zipPath} not found - run \`pnpm package:extension\` first`);
}

const manifest = await readJson('dist/extension/manifest.json');
const expectedVersion = process.env.CWS_EXPECTED_VERSION?.replace(/^v/, '');
if (expectedVersion && manifest.version !== expectedVersion) {
  fail(`dist/extension/manifest.json is version ${manifest.version}, expected ${expectedVersion}`);
}

const publisherId = process.env.CWS_PUBLISHER_ID;
const itemId = process.env.CWS_ITEM_ID;
const itemName = publisherId && itemId ? `publishers/${publisherId}/items/${itemId}` : null;

const uploadUrl = itemName
  ? `${STORE_BASE}/upload/v2/${itemName}:upload?uploadType=media`
  : `${STORE_BASE}/upload/v2/publishers/{publisherId}/items/{itemId}:upload`;
const publishUrl = itemName ? `${STORE_BASE}/v2/${itemName}:publish` : `${STORE_BASE}/v2/${itemName}:publish`;
const statusUrl = itemName ? `${STORE_BASE}/v2/${itemName}:fetchStatus` : `${STORE_BASE}/v2/${itemName}:fetchStatus`;

console.log(`package:        ${zipPath} (${(await readFile(zipPath)).byteLength} bytes)`);
console.log(`extension:      ${manifest.name} ${manifest.version} (${manifest.manifest_version})`);
console.log(`upload:         POST ${uploadUrl}`);
console.log(`publish:        POST ${publishUrl} ${JSON.stringify({ publishType, skipReview, blockOnWarnings })}`);
if (dryRun) {
  console.log('dry run: no requests were made');
  process.exit(0);
}

if (!publisherId || !itemId) fail('CWS_PUBLISHER_ID and CWS_ITEM_ID are required');
const credentials = await loadServiceAccount();
const token = await getAccessToken(credentials);
const zip = await readFile(zipPath);
const uploaded = await uploadPackage(token, zip);
console.log(`upload:         ${JSON.stringify(uploaded)}`);
await waitForUpload(token, uploaded);

const published = await publishItem(token);
console.log(`publish:        ${JSON.stringify(published)}`);
console.log(`done:           ${manifest.name} ${manifest.version} submitted (${publishType})`);

// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (!argument.startsWith('--')) continue;
    const key = argument.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith('--')) {
      result[key] = true;
    } else {
      result[key] = next;
      index += 1;
    }
  }
  return result;
}

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    fail(`cannot read ${path}: ${error.message}`);
  }
}

async function loadServiceAccount() {
  const inline = process.env.CWS_SERVICE_ACCOUNT_JSON;
  const file = process.env.CWS_SERVICE_ACCOUNT_FILE;
  let raw;
  if (inline) {
    raw = inline;
  } else if (file && existsSync(file)) {
    raw = await readFile(file, 'utf8');
  } else {
    fail('CWS_SERVICE_ACCOUNT_JSON or CWS_SERVICE_ACCOUNT_FILE is required');
  }
  let credentials;
  try {
    credentials = JSON.parse(raw);
  } catch (error) {
    fail(`service account JSON is invalid: ${error.message}`);
  }
  if (!credentials.client_email || !credentials.private_key) {
    fail('service account JSON must contain client_email and private_key');
  }
  return credentials;
}

async function getAccessToken(credentials) {
  const issuedAt = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = base64url(
    JSON.stringify({
      iss: credentials.client_email,
      scope: SCOPE,
      aud: TOKEN_URL,
      iat: issuedAt,
      exp: issuedAt + 3600,
    }),
  );
  const unsigned = `${header}.${claims}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(credentials.private_key, 'base64url');
  const assertion = `${unsigned}.${signature}`;

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  const payload = await readResponse(response, 'token exchange');
  if (!payload.access_token) fail(`token exchange returned no access_token: ${JSON.stringify(payload)}`);
  return payload.access_token;
}

async function uploadPackage(token, zip) {
  const response = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/zip',
    },
    body: zip,
  });
  return readResponse(response, 'upload');
}

async function waitForUpload(token, uploaded) {
  if (uploaded.uploadState === 'SUCCEEDED') return;
  if (uploaded.uploadState !== 'IN_PROGRESS') {
    fail(`upload failed with state ${uploaded.uploadState}`);
  }
  console.log('upload:         still in progress, polling fetchStatus...');
  for (let attempt = 0; attempt < 30; attempt += 1) {
    await sleep(2000);
    const response = await fetch(statusUrl, { headers: { Authorization: `Bearer ${token}` } });
    const status = await readResponse(response, 'fetchStatus');
    if (status.lastAsyncUploadState === 'SUCCEEDED') {
      console.log('upload:         finished');
      return;
    }
    if (status.lastAsyncUploadState === 'FAILED') fail('upload failed while polling');
  }
  fail('upload did not finish within 60 seconds');
}

async function publishItem(token) {
  const response = await fetch(publishUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ publishType, skipReview, blockOnWarnings }),
  });
  return readResponse(response, 'publish');
}

async function readResponse(response, action) {
  const text = await response.text();
  let payload;
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    payload = { raw: text };
  }
  if (!response.ok) {
    fail(`${action} failed with HTTP ${response.status}: ${JSON.stringify(payload).slice(0, 2000)}`);
  }
  return payload;
}

function base64url(value) {
  return Buffer.from(value).toString('base64url');
}

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
