#!/usr/bin/env node
/**
 * Measures what is really in public/audio, after the encoder has had its way with it. Exits 1 if anything is wrong.
 *   node tools/sound/check.mjs [--list]
 * Looks at: length, peak, loudness, brightness, what a phone's speaker keeps, DC, clicks at both ends, silence before the start of
 * a sound, seams of loops, and the size of everything.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { centroid, loudness, low, peak, RATE, sec, share, toDb } from './dsp.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const bank = JSON.parse(fs.readFileSync(path.join(root, 'src/audio/bank.json'), 'utf8'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public/audio/manifest.json'), 'utf8'));
const SEAM = 0.06;
/** What every MP3 begins with when no tag tells the decoder to leave it out. We write no tag, so that all decoders agree. */
const LEAD = 1105;
let wrong = 0;
const bad = (file, what) => { wrong++; console.log(`WRONG ${file}: ${what}`); };
export function decode(file) {
  const raw = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '2', '-ar', String(RATE), 'pipe:1'], { maxBuffer: 1 << 29 }).stdout;
  const x = new Float32Array(raw.buffer, raw.byteOffset, raw.length >> 2);
  const out = [new Float64Array(x.length / 2), new Float64Array(x.length / 2)];
  for (let i = 0; i < x.length / 2; i++) { out[0][i] = x[i * 2]; out[1][i] = x[i * 2 + 1]; }
  return out;
}
const rms = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / Math.max(1, b - a)); };
const lines = [];
for (const [cue, clips] of Object.entries(bank)) for (const clip of clips) {
  const [l, r] = decode(path.join(root, 'public/audio', clip.file)).map((c) => c.slice(Math.round((LEAD * RATE) / clip.rate)));
  const x = l.map((v, i) => (v + r[i]) / 2);
  const length = l.length / RATE;
  const p = Math.max(peak(l), peak(r));
  const dc = Math.abs(x.reduce((s, v) => s + v, 0) / x.length);
  const phone = share(x, 300);
  let note = '';
  if (length < clip.seconds) bad(clip.file, `cut short: ${length.toFixed(3)} of ${clip.seconds} s`);
  if (dc > 0.002) bad(clip.file, `DC ${dc.toFixed(4)}`);
  if (p > 1.6) bad(clip.file, `peak ${p.toFixed(2)}`);
  if (clip.loop) {
    // The same stretch one round apart must be the same sound; what is left is the encoder's own noise.
    let diff = 0;
    for (const c of [l, r].map((y) => low(y, 500))) { const a = sec(SEAM) - 1200, n = sec(clip.loop); let e = 0; for (let i = a; i < a + 2400; i++) e += (c[i] - c[i + n]) ** 2; diff = Math.max(diff, Math.sqrt(e / 2400) / (rms(c, a, a + 2400) + 1e-6)); }
    const jump = Math.max(...[l, r].map((c) => Math.abs(c[sec(SEAM) + sec(clip.loop)] - c[sec(SEAM) - 1])));
    const usual = Math.max(...[l, r].map((c) => { let m = 0; for (let i = 1; i < RATE; i++) m = Math.max(m, Math.abs(c[i] - c[i - 1])); return m; }));
    note = `seam ${toDb(diff).toFixed(0)} dB`;
    if (diff > 0.35) bad(clip.file, `the seam differs by ${toDb(diff).toFixed(1)} dB`);
    if (jump > usual * 1.1 + 0.01) bad(clip.file, `click at the seam ${jump.toFixed(3)} (usually at most ${usual.toFixed(3)})`);
  } else {
    if (Math.abs(x[sec(clip.seconds) - 1]) > 0.012 * p) bad(clip.file, 'does not end in silence');
    // Signals and shots must be there with their first sample.
    let on = 0; while (on < x.length && Math.abs(x[on]) < 0.05 * p) on++;
    note = `starts ${((on / RATE) * 1000).toFixed(1)} ms`;
    if (/^(shot|signal|hit|panel)/.test(cue) && on > sec(0.008)) bad(clip.file, `begins ${((on / RATE) * 1000).toFixed(1)} ms late`);
  }
  if (phone < 0.25 && !/^(heartbeat|thunder-far|music\.duel)/.test(cue)) bad(clip.file, `only ${(phone * 100).toFixed(0)} % above 300 Hz`);
  lines.push(`${clip.file.padEnd(34)} ${length.toFixed(2).padStart(6)} s  peak ${toDb(p).toFixed(1).padStart(5)}  LUFS ${loudness([l, r], { window: clip.loop ? 0 : 0.2 }).toFixed(1).padStart(6)}  centre ${centroid(x).toFixed(0).padStart(5)} Hz  phone ${(phone * 100).toFixed(0).padStart(3)} %  ${note}`);
}
if (process.argv.includes('--list')) console.log(lines.join('\n'));
const of = (dir) => manifest.files.filter((f) => f.file.startsWith(dir)).reduce((n, f) => n + f.bytes, 0);
for (const f of manifest.files) if (fs.statSync(path.join(root, 'public/audio', f.file)).size !== f.bytes) bad(f.file, 'is not the file in the manifest');
if (manifest.bytes > 9.2e6) bad('all', `${(manifest.bytes / 1e6).toFixed(2)} MB`);
if (of('core/') > 740e3) bad('core', `${(of('core/') / 1e3).toFixed(0)} KB`);
console.log(`${lines.length} files, ${(manifest.bytes / 1e6).toFixed(2)} MB, core ${(of('core/') / 1e3).toFixed(0)} KB, ${wrong} wrong`);
process.exit(wrong ? 1 : 0);
