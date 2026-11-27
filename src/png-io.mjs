// Reading the stored input PNG into RGBA, and writing a PNG from its chunks (IHDR, PLTE, tRNS, one IDAT, IEND).

import { inflateSync, crc32 } from 'node:zlib';

const SIGNATURE = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10);

/** The input screenshot: { width, height, rgba }. It is colour type 6, 8 bits, every row filter 0 (the task says). */
export function readRgbaPng(bytes) {
  let at = 8;
  let width = 0;
  let height = 0;
  const idat = [];
  while (at < bytes.length) {
    const len = readU32(bytes, at);
    const type = String.fromCharCode(bytes[at + 4], bytes[at + 5], bytes[at + 6], bytes[at + 7]);
    const data = bytes.subarray(at + 8, at + 8 + len);
    if (type === 'IHDR') { width = readU32(data, 0); height = readU32(data, 4); }
    else if (type === 'IDAT') idat.push(data);
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const row = raw.subarray(y * (stride + 1), (y + 1) * (stride + 1));
    if (row[0] !== 0) throw new Error(`row ${y} has filter ${row[0]}; the input is unfiltered`);
    rgba.set(row.subarray(1), y * stride);
  }
  return { width, height, rgba };
}

function readU32(b, at) {
  return ((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'latin1');
  Buffer.from(data.buffer, data.byteOffset, data.length).copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

/** A whole PNG: 8-bit, not interlaced, colour type `ct`, with an optional palette and tRNS, and one zlib stream. */
export function writePng(width, height, ct, plte, trns, zdata) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = ct;
  const parts = [Buffer.from(SIGNATURE), chunk('IHDR', ihdr)];
  if (plte) parts.push(chunk('PLTE', plte));
  if (trns) parts.push(chunk('tRNS', trns));
  parts.push(chunk('IDAT', zdata), chunk('IEND', new Uint8Array(0)));
  return Buffer.concat(parts);
}
