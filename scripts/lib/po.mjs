// GNU gettext .po parsing helpers.
// Only what this project needs: plain msgid/msgstr pairs, multi-line strings.

/** Parses a .po file into a Map<msgid, msgstr>. Later duplicates overwrite earlier ones. */
export function parsePo(text) {
  const lines = text.split(/\r?\n/);
  const entries = new Map();
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.startsWith('msgid ')) {
      index += 1;
      continue;
    }

    let msgid = decodePoString(line.slice('msgid '.length));
    index += 1;
    while (index < lines.length && lines[index].startsWith('"')) {
      msgid += decodePoString(lines[index]);
      index += 1;
    }

    while (index < lines.length && !lines[index].startsWith('msgstr')) index += 1;
    if (index >= lines.length) break;

    let msgstr = decodePoString(lines[index].slice('msgstr '.length));
    index += 1;
    while (index < lines.length && lines[index].startsWith('"')) {
      msgstr += decodePoString(lines[index]);
      index += 1;
    }

    entries.set(msgid, msgstr);
  }

  return entries;
}

function decodePoString(raw) {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('"') || !trimmed.endsWith('"')) return '';
  const body = trimmed.slice(1, -1);
  return body
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\r/g, '\r')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

// Ship keys are IDS_ + the 7-8 character ship index, e.g. IDS_PJSB018.
// The stricter pattern excludes UI/commander keys such as IDS_PASSWORD; the
// nation code check below excludes battle-mode keys such as IDS_PCVE004.
const SHIP_KEY_RE = /^IDS_(P[A-Z]{3}\d{3,4})$/;
const NATION_CODES = new Set(['AS', 'BS', 'FS', 'GS', 'HS', 'IS', 'JS', 'RS', 'SS', 'US', 'VS', 'WS', 'XS', 'ZS']);

/**
 * Extracts ship names keyed by the game-internal ship index.
 * The index is used verbatim by gamemodels3d URLs.
 */
export function extractShipNames(entries) {
  const names = {};
  for (const [key, value] of entries) {
    const match = key.match(SHIP_KEY_RE);
    if (!match) continue;
    const index = match[1].toLowerCase();
    if (!NATION_CODES.has(index.slice(1, 3).toUpperCase())) continue;
    const name = value.replace(/\u00a0/g, ' ').trim();
    if (!name) continue;
    names[index] = name;
  }
  return names;
}

/** Reads the metadata block at the top of a .po file (Project-Id-Version etc.). */
export function parsePoHeader(entries) {
  const header = entries.get('') ?? '';
  const result = {};
  for (const line of header.split('\n')) {
    const colon = line.indexOf(':');
    if (colon <= 0) continue;
    result[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return result;
}
