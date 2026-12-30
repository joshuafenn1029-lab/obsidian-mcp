/** A saved game as text, to carry it from the browser to the home-screen icon: DMD1.<length>.<checksum>.<the rest>. */
import { squeeze, unfold } from './pack';

const SIGNS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VALUE = new Map([...SIGNS].map((c, i) => [c, i]));

function toText(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const [a, b, c] = [bytes[i]!, bytes[i + 1], bytes[i + 2]];
    const n = (a << 16) | ((b ?? 0) << 8) | (c ?? 0);
    out += SIGNS[n >> 18]! + SIGNS[(n >> 12) & 63]! + (b === undefined ? '' : SIGNS[(n >> 6) & 63]!) + (c === undefined ? '' : SIGNS[n & 63]!);
  }
  return out;
}
function toBytes(text: string): Uint8Array {
  const out = new Uint8Array(Math.floor((text.length * 3) / 4));
  let hold = 0;
  let bits = 0;
  let at = 0;
  for (const c of text) { hold = ((hold << 6) | VALUE.get(c)!) & 0xffffff; bits += 6; if (bits >= 8) { bits -= 8; out[at++] = (hold >> bits) & 255; } }
  return out;
}
function checksum(text: string): string {
  let c = 0xffffffff;
  for (let i = 0; i < text.length; i++) { c ^= text.charCodeAt(i); for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); }
  return ((c ^ 0xffffffff) >>> 0).toString(36);
}

export function writeCode(json: string): string {
  const body = toText(squeeze(new TextEncoder().encode(json)));
  return `DMD1.${body.length.toString(36)}.${checksum(body)}.${body}`;
}

/** Forgives line breaks, and words written around the code. Nothing else. */
export function readCode(code: string): { ok: true; json: string } | { ok: false; why: string } {
  const no = (why: string): { ok: false; why: string } => ({ ok: false, why });
  const tidy = code.replace(/[\s\u00ad\u200b-\u200d\u2060\ufeff]+/g, '');
  if (!tidy) return no('There is nothing in the box yet.');
  const m = /DMD(\d+)\.([0-9a-z]+)\.([0-9a-z]+)\.([A-Za-z0-9_-]*)/.exec(tidy);
  if (!m) return no(/DMD\d/.test(tidy) ? 'The beginning of the code is damaged. Copy it again from the first letter.' : 'That is not a code from this game. It should begin with DMD1.');
  const [, format, size, sum, rest] = m as unknown as [string, string, string, string, string];
  if (format !== '1') return no('That code comes from a newer version of the game. Update this one first, then try again.');
  const length = parseInt(size, 36);
  if (rest.length < length) return no(`The end of the code is missing: ${length - rest.length} of ${length} signs. Copy all of it.`);
  const body = rest.slice(0, length);
  if (checksum(body) !== sum) return no('A sign in the code has changed on the way. Copy it again, and do not type it.');
  try { return { ok: true, json: new TextDecoder('utf-8', { fatal: true }).decode(unfold(toBytes(body))) }; } catch { return no('The code arrived whole, but it cannot be read.'); }
}
