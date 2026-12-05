// Minimal GNU gettext .mo reader.
// Parses the string tables only; enough to read WoWs `global.mo` files.
//
// Format (gettext manual):
//   offset 0  magic       0x950412de (little endian) / 0xde120495 (big endian)
//   offset 4  revision
//   offset 8  N           number of strings
//   offset 12 offset of the msgid descriptor table
//   offset 16 offset of the msgstr descriptor table
// Each descriptor is two u32 values: (length, offset). Lengths include the
// trailing NUL byte of the string.

/**
 * @param {Uint8Array} bytes
 * @returns {Map<string, string>} msgid -> msgstr (first plural form, NULs stripped)
 */
export function parseMo(bytes) {
  if (bytes.byteLength < 28) throw new Error('file too small for a .mo file');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = view.getUint32(0, false);
  let littleEndian;
  if (magic === 0x950412de) littleEndian = false; // magic stored big-endian
  else if (magic === 0xde120495) littleEndian = true; // magic stored little-endian
  else throw new Error(`not a .mo file (magic 0x${magic.toString(16)})`);

  const getUint32 = (offset) => view.getUint32(offset, littleEndian);
  const revision = getUint32(4);
  if (revision !== 0 && revision !== 1) {
    throw new Error(`unsupported .mo revision ${revision}`);
  }

  const count = getUint32(8);
  const originalsOffset = getUint32(12);
  const translationsOffset = getUint32(16);
  if (count > 1_000_000) throw new Error(`implausible .mo string count ${count}`);
  if (originalsOffset + count * 8 > bytes.byteLength || translationsOffset + count * 8 > bytes.byteLength) {
    throw new Error('.mo descriptor tables out of bounds');
  }

  const decoder = new TextDecoder('utf-8');

  const readString = (tableOffset, index) => {
    const length = getUint32(tableOffset + index * 8);
    const offset = getUint32(tableOffset + index * 8 + 4);
    if (offset + length > bytes.byteLength) throw new Error('.mo string out of bounds');
    const text = decoder.decode(bytes.subarray(offset, offset + length));
    // Strip the trailing NUL, and keep the first plural form only.
    return text.replace(/\0+$/u, '').split('\0')[0];
  };

  const entries = new Map();
  for (let i = 0; i < count; i += 1) {
    const msgid = readString(originalsOffset, i);
    if (!msgid) continue;
    entries.set(msgid, readString(translationsOffset, i));
  }
  return entries;
}
