/**
 * One document, two shelves: localStorage, which is instant, and IndexedDB, which outlives some of the ways a browser loses the first.
 * Whichever is newer and whole wins, and restores the other. Nothing is written before both have been read.
 */
import { isObject } from './repair';

/** Raise together with a step in MIGRATIONS when a saved field changes its meaning. A new field needs neither: `repair` fills it in. */
export const SAVE_VERSION = 1;
export const KEY = 'dmd:save';
export const BROKEN = 'dmd:save-broken';
export const NEWER = 'dmd:save-newer';

export interface SaveDoc { v: number; /** When it was written. Always larger than the one before, even if the clock was put back. */ at: number; profile: unknown; backstage?: unknown }
export type Migration = (doc: Record<string, unknown>) => Record<string, unknown>;
/** MIGRATIONS[n] turns a document of version n into one of version n + 1. */
export const MIGRATIONS: Record<number, Migration> = {};

export interface Disk { get(key: string): string | null; set(key: string, text: string): void; remove(key: string): void }
export interface Mirror { get(): Promise<string | null>; set(text: string): Promise<void> }
/** setTimeout, or a test's idea of it. Returns the way to call it off. */
export type Later = (fn: () => void, ms: number) => () => void;

export type Reading = { kind: 'none' } | { kind: 'broken'; text: string } | { kind: 'read'; text: string; doc: SaveDoc; newer: boolean };

/** Turns text into a document of this version, or says why not. Never throws. */
export function readDoc(text: string | null, version = SAVE_VERSION, steps: Record<number, Migration> = MIGRATIONS): Reading {
  if (text === null || text === '') return { kind: 'none' };
  try {
    let doc: unknown = JSON.parse(text);
    if (!isObject(doc) || !isObject(doc.profile) || typeof doc.v !== 'number' || !Number.isInteger(doc.v)) return { kind: 'broken', text };
    const newer = doc.v > version;
    for (let v = doc.v; v < version; v++) {
      const step = steps[v];
      if (step) doc = step(doc as Record<string, unknown>);
      if (!isObject(doc) || !isObject(doc.profile)) return { kind: 'broken', text };
    }
    const at = isObject(doc) && typeof doc.at === 'number' && Number.isFinite(doc.at) ? doc.at : 0;
    return { kind: 'read', text, newer, doc: { v: version, at, profile: (doc as Record<string, unknown>).profile, backstage: (doc as Record<string, unknown>).backstage } };
  } catch { return { kind: 'broken', text }; }
}

const PATIENCE = 2500;
const SOON = 400;

export class Vault {
  /** The disk has been read, so it may be written. */
  open = false;
  private at = 0;
  private dirty = false;
  private callOff: (() => void) | null = null;
  private mirrorBusy = false;
  private mirrorNext: string | null = null;
  private mirrorGone = false;

  constructor(private readonly o: { disk: Disk | null; mirror: Mirror | null; now(): number; later: Later; compose(): { profile: unknown; backstage: unknown } }) {}

  private fetch(key: string): string | null { try { return this.o.disk?.get(key) ?? null; } catch { return null; } }
  /** Puts something aside that the player may want back. Best effort: it must never cost the real save its place. */
  keep(key: string, text: string): void { try { this.o.disk?.set(key, text); } catch { /* no room for keepsakes */ } }

  /** Both shelves, newest first. */
  async read(): Promise<Reading[]> {
    const near = readDoc(this.fetch(KEY));
    let far: Reading = { kind: 'none' };
    if (this.o.mirror) {
      // Some browsers never answer; a game that waits for them never starts. The mirror then sits this session out.
      let cancel = (): void => {};
      const patience = new Promise<'late'>((done) => { cancel = this.o.later(() => done('late'), PATIENCE); });
      const answer = await Promise.race([this.o.mirror.get().catch(() => 'late' as const), patience]);
      cancel();
      if (answer === 'late') this.mirrorGone = true; else far = readDoc(answer);
    }
    const both = [near, far].filter((r) => r.kind !== 'none');
    const age = (r: Reading): number => (r.kind === 'read' ? r.doc.at : -1);
    both.sort((a, b) => age(b) - age(a));
    this.at = Math.max(0, ...both.map(age));
    return both;
  }

  touch(): void {
    if (!this.open) return;
    this.dirty = true;
    this.callOff ??= this.o.later(() => { this.callOff = null; this.flush(); }, SOON);
  }

  flush(): void {
    this.callOff?.();
    this.callOff = null;
    if (!this.open || !this.dirty) return;
    this.dirty = false;
    this.at = Math.max(this.at + 1, this.o.now());
    const doc: SaveDoc = { v: SAVE_VERSION, at: this.at, ...this.o.compose() };
    const text = JSON.stringify(doc);
    try { this.o.disk?.set(KEY, text); } catch {
      // Full. The keepsakes go first; if that is not enough the mirror still has it.
      try { this.o.disk?.remove(BROKEN); this.o.disk?.remove(NEWER); this.o.disk?.set(KEY, text); } catch { /* play on */ }
    }
    this.reflect(text);
  }

  /** One write at a time; whatever came meanwhile is written once, afterwards. */
  private reflect(text: string): void {
    if (!this.o.mirror || this.mirrorGone) return;
    if (this.mirrorBusy) { this.mirrorNext = text; return; }
    this.mirrorBusy = true;
    const done = (): void => { this.mirrorBusy = false; const next = this.mirrorNext; this.mirrorNext = null; if (next !== null) this.reflect(next); };
    this.o.mirror.set(text).then(done, done);
  }
}
