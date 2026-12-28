import { sha1 as digest } from '@noble/hashes/legacy.js';
import { unzlibSync, zlibSync } from 'fflate';

/** Small helpers that every part may use. They do the dull work, never the interesting one. */

export const bytes = (value: string): Uint8Array => new TextEncoder().encode(value);
export const text = (value: Uint8Array): string => new TextDecoder().decode(value);

/** Puts texts and bytes together, in one row of bytes. */
export function join(...pieces: (string | Uint8Array)[]): Uint8Array {
  const rows = pieces.map((piece) => {
    if (typeof piece === 'string') return bytes(piece);
    if (piece instanceof Uint8Array) return piece;
    throw new TypeError(`join() can only take text and bytes, not ${typeof piece}`);
  });
  const all = new Uint8Array(rows.reduce((sum, row) => sum + row.length, 0));
  let at = 0;
  for (const row of rows) {
    all.set(row, at);
    at += row.length;
  }
  return all;
}

export const bytesToHex = (value: Uint8Array): string =>
  Array.from(value, (byte) => byte.toString(16).padStart(2, '0')).join('');

export function hexToBytes(hex: string): Uint8Array {
  if (!/^([0-9a-f]{2})*$/.test(hex)) throw new Error(`"${hex}" is not hexadecimal`);
  return Uint8Array.from(hex.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));
}

const input = (value: string | Uint8Array) => (typeof value === 'string' ? bytes(value) : value);

export const sha1 = (value: string | Uint8Array): string => bytesToHex(digest(input(value)));
export const deflate = (value: string | Uint8Array): Uint8Array => zlibSync(input(value));
export const inflate = (value: Uint8Array): Uint8Array => unzlibSync(value);
