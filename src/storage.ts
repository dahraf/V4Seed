// The files in which Chrome keeps the data of an extension (LevelDB): .log files, cut in pieces, and .ldb files, compressed with Snappy.
// Without this, a value that crosses a cut or was compressed cannot be read back. Formats: doc/table_format.md and doc/log_format.md of LevelDB, format_description.txt of Snappy.

const MAGIC = [0x57, 0xfb, 0x80, 0x8b, 0x24, 0x75, 0x47, 0xdb];
const MOST = 2 ** 26; // all blocks together, so that a hostile file cannot fill the memory
const LOG_BLOCK = 32768;

// A number of 7 bits per byte: [value, the place after it].
function varint(b: Uint8Array, at: number): [number, number] {
  let value = 0;
  for (let i = 0; i < 8; i++) {
    if (at >= b.length) break;
    value += (b[at] & 127) * 2 ** (7 * i);
    if (b[at++] < 128) return [value, at];
  }
  throw new Error('damaged');
}

export function unsnappy(b: Uint8Array): Uint8Array {
  let [size, at] = varint(b, 0);
  // Three bytes make at most 64.
  if (size > MOST || size > b.length * 22 + 64) throw new Error('damaged');
  const out = new Uint8Array(size);
  let end = 0;
  while (at < b.length) {
    const tag = b[at++], kind = tag & 3;
    let length = (tag >> 2) + 1, back = 0;
    const more = kind === 0 ? Math.max(length - 60, 0) : kind === 1 ? 1 : kind === 2 ? 2 : 4;
    if (at + more > b.length) throw new Error('damaged');
    let number = 0;
    for (let i = 0; i < more; i++) number += b[at++] * 2 ** (8 * i);
    if (kind === 0) {
      if (more) length = number + 1;
      if (at + length > b.length || end + length > size) throw new Error('damaged');
      out.set(b.subarray(at, at + length), end);
      at += length;
    } else {
      if (kind === 1) { length = ((tag >> 2) & 7) + 4; back = (tag >> 5) * 256 + number; } else back = number;
      if (!back || back > end || end + length > size) throw new Error('damaged');
      for (let i = 0; i < length; i++) out[end + i] = out[end + i - back]; // byte by byte: a piece can repeat itself
    }
    end += length;
  }
  if (end !== size) throw new Error('damaged');
  return out;
}

function table(b: Uint8Array): Uint8Array[] {
  const block = (at: number, size: number) => {
    if (at + size >= b.length) throw new Error('damaged');
    const raw = b.subarray(at, at + size);
    return b[at + size] === 1 ? unsnappy(raw) : raw;
  };
  let [, at] = varint(b, b.length - 48);
  [, at] = varint(b, at);
  let place, size;
  [place, at] = varint(b, at);
  [size, at] = varint(b, at);
  const index = block(place, size);
  const out = [];
  let total = 0;
  const end = index.length - 4 - 4 * new DataView(index.buffer, index.byteOffset, index.length).getUint32(index.length - 4, true);
  for (let i = 0; i < end;) {
    let own, value;
    [, i] = varint(index, i);
    [own, i] = varint(index, i);
    [value, i] = varint(index, i);
    i += own;
    const [from, then] = varint(index, i);
    try { out.push(block(from, varint(index, then)[0])); } catch { /* one damaged block does not hide the others */ }
    total += out.at(-1)?.length ?? 0;
    if (total > MOST) break;
    i += value;
  }
  return out;
}

function log(b: Uint8Array): Uint8Array[] {
  const out = [];
  for (let start = 0; start < b.length; start += LOG_BLOCK) {
    const stop = Math.min(start + LOG_BLOCK, b.length);
    for (let at = start; at + 7 <= stop;) {
      const size = b[at + 4] + b[at + 5] * 256, kind = b[at + 6];
      if (kind < 1 || kind > 4 || at + 7 + size > stop) break;
      out.push(b.subarray(at + 7, at + 7 + size));
      at += 7 + size;
    }
  }
  return out;
}

// The file as text, one letter for each byte. What could be read back stands after the file itself, because the last copy counts as the newest.
export function storageText(b: Uint8Array): string {
  const text = (x: Uint8Array) => new TextDecoder('latin1').decode(x);
  const raw = text(b);
  if (/^\s*[[{]/.test(raw.slice(0, 200))) return raw;
  let pieces: Uint8Array[] = [];
  try { pieces = b.length > 48 && MAGIC.every((x, i) => b[b.length - 8 + i] === x) ? table(b) : log(b); } catch { /* the raw text is what is left */ }
  // The pieces of a log belong together, the blocks of a table do not.
  return pieces.length ? raw + '\n' + pieces.map(text).join('') : raw;
}
