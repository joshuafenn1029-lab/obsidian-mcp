#!/usr/bin/env node
/**
 * Makes every sound in the game from nothing.
 *
 *   node tools/sound/make.mjs                 all of them, into public/audio, with src/audio/bank.json and public/audio/manifest.json
 *   node tools/sound/make.mjs --only "^shot"  only the names that match; the rest of the bank stays as it is
 *   node tools/sound/make.mjs --wav folder    also writes what went into the encoder, for looking at
 *   node tools/sound/make.mjs --jobs 2        how many at once (2)
 *
 * Plain Node, no packages; ffmpeg with libmp3lame does the packing. Same input, same files.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { dB, high, loudness, peak, RATE, scale, sec, shorten, toDb, trim } from './dsp.mjs';
import { SOUNDS } from './list.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '../../public/audio');
const BANK = path.join(HERE, '../../src/audio/bank.json');
/** Loops carry this much of their own beginning at the end, so that the seam can lie anywhere inside, whatever a decoder adds or cuts. */
const LAP = 0.15;

/** How loud it seems, half of it judged through a phone. */
export const seems = (sound, window) => (loudness(sound, { window }) + loudness(sound, { window, phone: true })) / 2;

function finish(spec) {
  let sound = high(spec.make(), 28, undefined, Boolean(spec.loop));
  const chans = () => (Array.isArray(sound) ? sound : [sound]);
  if (!spec.loop) sound = trim(shorten(sound, spec.floor), spec.rise, spec.tail);
  scale(sound, (spec.top ?? 0.92) / (peak(sound) || 1));
  if (chans().some((c) => c.some((x) => !Number.isFinite(x)))) throw new Error('not a number in it');
  const seconds = chans()[0].length / RATE;
  if (spec.loop && Math.abs(seconds - spec.loop) > 1e-9) throw new Error(`is ${seconds} s long, not ${spec.loop}`);
  const level = seems(sound, spec.window ?? (spec.loop ? 3 : 0.2));
  if (spec.loop) sound = chans().map((c) => { const x = new Float64Array(c.length + sec(LAP)); x.set(c); x.set(c.subarray(0, sec(LAP)), c.length); return x; });
  return { chans: chans(), seconds, level };
}

function encode({ chans }, spec, file) {
  const n = chans[0].length;
  const raw = new Float32Array(n * chans.length);
  chans.forEach((c, k) => { for (let i = 0; i < n; i++) raw[i * chans.length + k] = c[i]; });
  const quality = spec.kbps ? ['-b:a', `${spec.kbps}k`, ...(spec.abr ? ['-abr', '1'] : [])] : ['-q:a', String(spec.q)];
  const input = ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', String(chans.length), '-i', 'pipe:0'];
  const made = spawnSync('ffmpeg', [...input, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-af', `aresample=${spec.rate}:resampler=soxr:precision=28`, '-c:a', 'libmp3lame', ...quality, '-compression_level', '0', '-id3v2_version', '0', '-f', 'mp3', 'pipe:1'], { input: Buffer.from(raw.buffer), maxBuffer: 1 << 28 });
  if (made.status !== 0) throw new Error(`ffmpeg: ${made.stderr}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, made.stdout);
  return made.stdout.length;
}

function make(name, wav) {
  const spec = SOUNDS.find((s) => s.name === name);
  const started = performance.now();
  const done = finish(spec);
  const file = `${spec.folder}/${name}.mp3`;
  const bytes = encode(done, spec, path.join(OUT, file));
  if (wav) {
    fs.mkdirSync(wav, { recursive: true });
    const raw = new Float32Array(done.chans[0].length * done.chans.length);
    done.chans.forEach((c, k) => { for (let i = 0; i < c.length; i++) raw[i * done.chans.length + k] = c[i]; });
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', String(done.chans.length), '-i', 'pipe:0', '-c:a', 'pcm_f32le', path.join(wav, `${name}.wav`)], { input: Buffer.from(raw.buffer) });
  }
  const gain = dB(spec.loud - done.level);
  return { name, cue: spec.cue, bytes, ms: performance.now() - started, peak: peak(done.chans), level: done.level, clip: { file, seconds: +done.seconds.toFixed(4), rate: spec.rate, gain: +gain.toFixed(3), ...(spec.loop ? { loop: spec.loop } : {}) } };
}

if (!isMainThread) {
  parentPort.on('message', (name) => { try { parentPort.postMessage(make(name, workerData.wav)); } catch (error) { parentPort.postMessage({ name, error: error.stack }); } });
} else {
  const args = process.argv.slice(2);
  const flag = (name, or) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; };
  const only = flag('only') && new RegExp(flag('only'));
  const wanted = SOUNDS.filter((s) => !only || only.test(s.name));
  if (new Set(SOUNDS.map((s) => s.name)).size !== SOUNDS.length) throw new Error('two sounds with one name');
  const started = performance.now();
  const results = new Map();
  let failed = 0;
  // The long ones first, so that nobody waits for one of them at the end.
  const queue = [...wanted].sort((a, b) => (b.loop ?? b.weight ?? 0) - (a.loop ?? a.weight ?? 0)).map((s) => s.name);
  await Promise.all(Array.from({ length: Math.min(Number(flag('jobs', 2)), queue.length) }, () => new Promise((resolve) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { wav: flag('wav') } });
    const next = () => { const name = queue.shift(); if (name) worker.postMessage(name); else void worker.terminate().then(resolve); };
    worker.on('message', (r) => { if (r.error) { failed++; console.error(`FAILED ${r.name}: ${r.error}`); } else results.set(r.name, r); next(); });
    worker.on('error', (e) => { failed++; console.error(e); resolve(); });
    next();
  })));

  const old = only && fs.existsSync(BANK) ? JSON.parse(fs.readFileSync(BANK, 'utf8')) : {};
  const before = new Map(Object.values(old).flat().map((c) => [c.file, c]));
  const bank = {};
  for (const s of SOUNDS) { const clip = results.get(s.name)?.clip ?? before.get(`${s.folder}/${s.name}.mp3`); if (clip) (bank[s.cue] ??= []).push(clip); }
  // Nothing stays behind that nobody asks for any more.
  const kept = new Set(Object.values(bank).flat().map((c) => c.file));
  for (const folder of fs.existsSync(OUT) ? fs.readdirSync(OUT, { withFileTypes: true }).filter((e) => e.isDirectory()) : []) for (const f of fs.readdirSync(path.join(OUT, folder.name))) if (f.endsWith('.mp3') && !kept.has(`${folder.name}/${f}`)) fs.rmSync(path.join(OUT, folder.name, f));
  fs.writeFileSync(BANK, `{\n${Object.entries(bank).map(([cue, clips]) => `  ${JSON.stringify(cue)}: ${JSON.stringify(clips)}`).join(',\n')}\n}\n`);
  const files = [...kept].sort().map((file) => { const data = fs.readFileSync(path.join(OUT, file)); return { file, bytes: data.length, hash: createHash('sha256').update(data).digest('hex').slice(0, 10) }; });
  const total = files.reduce((n, f) => n + f.bytes, 0);
  fs.writeFileSync(path.join(OUT, 'manifest.json'), `${JSON.stringify({ bytes: total, files }, null, 1)}\n`);

  for (const s of wanted) { const r = results.get(s.name); if (r) console.log(`${r.name.padEnd(22)} ${r.clip.seconds.toFixed(2).padStart(6)} s  peak ${toDb(r.peak).toFixed(1).padStart(5)}  seems ${r.level.toFixed(1).padStart(6)}  gain ${r.clip.gain.toFixed(2).padStart(5)}  ${(r.bytes / 1024).toFixed(1).padStart(7)} KB  ${(r.ms / 1000).toFixed(1).padStart(5)} s`); }
  const by = {};
  for (const f of files) { const k = f.file.split('/')[0]; by[k] = (by[k] ?? 0) + f.bytes; }
  console.log(`${files.length} files, ${(total / 1e6).toFixed(2)} MB (${Object.entries(by).map(([k, v]) => `${k} ${(v / 1e3).toFixed(0)} KB`).join(', ')}), ${((performance.now() - started) / 1000).toFixed(0)} s`);
  if (failed) process.exit(1);
}
