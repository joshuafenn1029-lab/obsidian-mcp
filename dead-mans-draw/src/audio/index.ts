// CONTRACT: the game's ears. Never throws and never blocks: a sound that is missing, late or refused is simply not heard.
import { clamp, lerp } from '../core/math';
import type { SignalId } from '../types/common';
import type { Settings } from '../types/profile';
import bankFile from './bank.json';
import type { AmbienceId, Answer, Cue, MusicId, Voice } from './cues';

export interface PlayOptions {
  volume?: number;
  /** -1 left, 1 right. */
  pan?: number;
  rate?: number;
  /** Seconds. Slow motion stretches them. */
  delay?: number;
  /** Where it has got to when it is over: things that fly past. */
  panTo?: number;
  /** 0-1: distance takes the edge off. */
  far?: number;
}
export interface AudioApi {
  /** Must be called from a tap. Safe to call on every tap. */
  unlock(): void;
  /** Decodes what is needed first. Resolves quickly even when offline or blocked. */
  prepare(): Promise<void>;
  play(cue: Cue, options?: PlayOptions): void;
  ambience(id: AmbienceId | null, fade?: number): void;
  music(id: MusicId | null, fade?: number): void;
  /** 0-1: the last moments before the signal. Ambience thins out, the heart comes in. */
  setTension(v: number): void;
  /** 1 is normal. Slow motion lowers and muffles everything. */
  setTimeScale(v: number): void;
  apply(settings: Pick<Settings, 'master' | 'music' | 'effects' | 'ambience' | 'mute' | 'ignoreSilent'>): void;
  suspend(): void;
  resume(): void;
}

/** One file, as tools/sound/make.mjs left it. `loop` is the length of one round; the file carries a little more than that. */
interface Clip { file: string; seconds: number; rate: number; gain: number; loop?: number }
const bank = bankFile as Record<string, Clip[] | undefined>;
/** What a loop's file has beyond one round (LAP in make.mjs), and where inside it we put the seam. */
const LAP = 0.15;
const SEAM = 0.06;

/** What each place sounds like: how it answers a shot, and what may happen there by itself. Never anything like its own signal. */
const PLACES: Record<AmbienceId, { answer: Answer; eve: SignalId; now: Cue[] }> = {
  town: { answer: 'street', eve: 'bell', now: ['horse', 'wind-gust', 'crow', 'wind-gust'] },
  saloon: { answer: 'room', eve: 'glass', now: ['step.boards', 'laugh'] },
  desert: { answer: 'canyon', eve: 'crow', now: ['wind-gust', 'coyote', 'wind-gust'] },
  forest: { answer: 'forest', eve: 'thunder', now: ['owl', 'crow', 'wind-gust'] },
  ghost: { answer: 'street', eve: 'shutter', now: ['wind-gust', 'owl', 'wind-gust'] },
  railroad: { answer: 'street', eve: 'whistle', now: ['horse', 'wind-gust'] },
  ranch: { answer: 'open', eve: 'anvil', now: ['horse', 'crow', 'wind-gust'] },
  mine: { answer: 'quarry', eve: 'steam', now: ['thunder-far', 'wind-gust'] },
  grave: { answer: 'open', eve: 'toll', now: ['owl', 'crow', 'wind-gust', 'coyote'] },
  night: { answer: 'open', eve: 'bell', now: ['owl', 'coyote'] },
};
/** Bigger revolvers wake more of the place: [level, pitch]. */
const REPORT: Record<Voice, [number, number]> = { standard: [1, 1], heavy: [1.25, 0.9], light: [0.7, 1.12], crisp: [0.9, 1.08], thunder: [1.4, 0.84], grave: [1.15, 0.86], silver: [0.85, 1.1] };
/** Until every piece has its own recording: what to play instead. */
const STAND_IN: Partial<Record<MusicId, MusicId>> = { final: 'boss', boss: 'duel', board: 'menu', map: 'menu', 'victory-lap': 'menu' };

const VOICES = 26;
/** Who may push whom out when all hands are busy. */
const rank = (cue: string): number => (/^(shot|signal|panel)/.test(cue) ? 3 : /^(hit|death|body|answer|stamp|loot|victory|defeat|boss|legend)/.test(cue) ? 2 : /^(step|spur|cloth|breath|wind|horse|crow|owl)/.test(cue) ? 0 : 1);
/** Things that belong to the person holding the phone, not to the street: slow motion leaves them alone. */
const mine = (cue: string): boolean => /^(ui\.|stamp|poster|coin|buy|upgrade|unlock|loot|victory|defeat|draw-game|boss-|legend|territory|rank|achievement|slowmo|panel|heartbeat|tick)/.test(cue);
/** The same thing twice in a row is never quite the same. Tuned things only change their level. */
const tuned = (cue: string): boolean => /^(signal|loot|victory|defeat|draw-game|boss-|legend|territory|rank|achievement|unlock|upgrade|panel|tension|answer|nerve)/.test(cue);

interface Voiced { cue: string; rank: number; at: number; src: AudioBufferSourceNode; out: GainNode; rate: number; slows: boolean }
interface Deck { id: string; files: string[]; srcs: AudioBufferSourceNode[]; out: GainNode; near: GainNode | null }
interface Rig {
  ctx: AudioContext;
  master: GainNode;
  effects: GainNode;
  self: GainNode;
  music: GainNode;
  ambience: GainNode;
  /** Everything in the street goes through here; slow motion closes it. */
  street: BiquadFilterNode;
  musicLid: BiquadFilterNode;
  duck: GainNode;
  airLid: BiquadFilterNode;
  air: GainNode;
  band: GainNode;
  /** The last wire before the speaker. */
  last: AudioNode;
}

class Ears implements AudioApi {
  private rig: Rig | null = null;
  private refused = false;
  private readonly ready = new Map<string, AudioBuffer>();
  private readonly coming = new Map<string, Promise<AudioBuffer | null>>();
  private readonly active = new Set<Voiced>();
  private readonly lastTake = new Map<string, number>();
  private readonly waiting: { cue: Cue; options: PlayOptions; left: number }[] = [];
  private settings = { master: 1, music: 0.8, effects: 1, ambience: 0.8, mute: false, ignoreSilent: false };
  private readonly decks: { music: Deck | null; ambience: Deck | null } = { music: null, ambience: null };
  private readonly wanted: { music: MusicId | null; ambience: AmbienceId | null } = { music: null, ambience: null };
  private tension = 0;
  private scale = 1;
  private nextBeat = 0;
  private away = false;
  private slowSince = 0;
  private dragging = false;
  private dragged = -1e9;
  private listening = false;

  /* --------------------------------------------------------------- the desk */

  private desk(): Rig | null {
    if (this.rig || this.refused) return this.rig;
    try {
      const Ctx = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) { this.refused = true; return null; }
      this.session();
      const ctx = new Ctx({ latencyHint: 'interactive' });
      const gain = (to: AudioNode, v = 1) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
      const lid = (to: AudioNode) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 19000; f.Q.value = 0.5; f.connect(to); return f; };
      // At the end: a hand on the fader, then a soft wall. Browsers add make-up gain to a compressor (0.6 of what it takes off a full signal); `level` gives it back, all but a little.
      const wall = ctx.createWaveShaper();
      const curve = new Float32Array(2049);
      for (let i = 0; i < curve.length; i++) { const x = (i / 1024 - 1) * 1.6; const m = Math.abs(x); curve[i] = Math.sign(x) * (m < 0.75 ? m : 0.75 + 0.22 * Math.tanh((m - 0.75) / 0.22)); }
      wall.curve = curve;
      wall.connect(ctx.destination);
      const level = gain(wall, (1.22 * 10 ** ((-6 * (1 - 1 / 8) * 0.6) / 20)) / 1.6);
      const hand = ctx.createDynamicsCompressor();
      hand.threshold.value = -6; hand.knee.value = 0; hand.ratio.value = 8; hand.attack.value = 0.002; hand.release.value = 0.16;
      hand.connect(level);
      const master = gain(hand, 0);
      const effects = gain(master);
      const self = gain(master);
      const music = gain(master);
      const ambience = gain(master);
      const street = lid(effects);
      const musicLid = lid(music);
      const duck = gain(musicLid);
      const band = gain(duck);
      const airDuck = gain(ambience);
      const airLid = lid(airDuck);
      const air = gain(airLid);
      this.rig = { ctx, master, effects, self, music, ambience, street, musicLid, duck, airLid, air, band, last: wall };
      this.airDuck = airDuck;
      this.levels(0);
      ctx.onstatechange = () => { if (!this.away && (ctx.state as string) === 'interrupted') this.wake(); };
    } catch { this.refused = true; }
    return this.rig;
  }
  private airDuck: GainNode | null = null;

  /** Moves a dial without a click, from wherever it is now. */
  private glide(p: AudioParam, to: number, time: number): void {
    const now = this.rig?.ctx.currentTime ?? 0;
    p.cancelScheduledValues(now);
    if (time <= 0) p.setValueAtTime(to, now); else p.setTargetAtTime(to, now, time);
  }
  private session(): void {
    try { const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s) s.type = this.settings.ignoreSilent ? 'playback' : 'ambient'; } catch { /* not on this phone */ }
  }
  private levels(time = 0.06): void {
    const { rig, settings: s } = this;
    if (!rig) return;
    // Ears count in ratios, sliders in steps: the square sits well between the two.
    this.glide(rig.master.gain, s.mute ? 0 : clamp(s.master) ** 2, time);
    this.glide(rig.effects.gain, clamp(s.effects) ** 2, time);
    this.glide(rig.self.gain, clamp(s.effects) ** 2, time);
    this.glide(rig.music.gain, clamp(s.music) ** 2, time);
    this.glide(rig.ambience.gain, clamp(s.ambience) ** 2, time);
  }
  apply(settings: Pick<Settings, 'master' | 'music' | 'effects' | 'ambience' | 'mute' | 'ignoreSilent'>): void {
    const silent = this.settings.ignoreSilent !== settings.ignoreSilent;
    this.settings = { master: settings.master, music: settings.music, effects: settings.effects, ambience: settings.ambience, mute: settings.mute, ignoreSilent: settings.ignoreSilent };
    if (silent) this.session();
    this.guard(() => this.levels());
  }
  private guard(fn: () => void): void { try { fn(); } catch { /* a silent moment is better than a broken game */ } }

  /* ------------------------------------------------------- waking and sleeping */

  unlock(): void {
    this.guard(() => {
      this.listen();
      const rig = this.desk();
      if (!rig || this.away) return;
      if (rig.ctx.state !== 'running') {
        // iPhones only believe a tap that makes a sound, however quiet.
        const src = rig.ctx.createBufferSource();
        src.buffer = rig.ctx.createBuffer(1, 1, rig.ctx.sampleRate);
        src.connect(rig.ctx.destination);
        src.start(0);
        this.wake();
      }
    });
  }
  /** iPhones accept the lifting of a finger, not its landing; and after a call they want to be asked again. So every touch asks, while it is needed. */
  private listen(): void {
    if (this.listening || typeof document === 'undefined') return;
    this.listening = true;
    const ask = () => { if (this.rig && !this.away && this.rig.ctx.state !== 'running') this.unlock(); };
    for (const type of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(type, ask, { capture: true, passive: true });
  }
  private wake(): void {
    const ctx = this.rig?.ctx;
    if (!ctx || ctx.state === 'closed') return;
    void ctx.resume().catch(() => {});
    // After an interruption Safari sometimes says "running" while its clock stands still. Off and on again helps.
    const was = ctx.currentTime;
    setTimeout(() => { if (!this.away && ctx.state === 'running' && ctx.currentTime === was) void ctx.suspend().then(() => ctx.resume()).catch(() => {}); }, 700);
  }
  suspend(): void { this.away = true; this.guard(() => { const c = this.rig?.ctx; if (c && c.state !== 'closed') void c.suspend().catch(() => {}); }); }
  resume(): void { this.away = false; this.guard(() => { this.session(); this.wake(); }); }

  /* ------------------------------------------------------------------ files */

  private load(clip: Clip): Promise<AudioBuffer | null> {
    const got = this.ready.get(clip.file);
    if (got) return Promise.resolve(got);
    const known = this.coming.get(clip.file);
    if (known) return known;
    const job = (async () => {
      try {
        const rig = this.desk();
        if (!rig) return null;
        const res = await fetch(new URL(`${import.meta.env.BASE_URL}audio/${clip.file}`, document.baseURI));
        if (!res.ok) return null;
        const buffer = await rig.ctx.decodeAudioData(await res.arrayBuffer());
        this.ready.set(clip.file, buffer);
        return buffer;
      } catch { return null; } finally { this.coming.delete(clip.file); }
    })();
    this.coming.set(clip.file, job);
    return job;
  }
  private async loadAll(clips: Clip[], hands = 5): Promise<void> {
    const queue = [...clips];
    await Promise.all(Array.from({ length: hands }, async () => { for (let c = queue.shift(); c; c = queue.shift()) await this.load(c); }));
  }
  private prepared: Promise<void> | null = null;
  prepare(): Promise<void> {
    return (this.prepared ??= (async () => {
      this.listen();
      if (!this.desk()) return;
      const all = Object.entries(bank).flatMap(([cue, clips]) => (clips ?? []).map((clip) => ({ cue, clip })));
      const taps = all.filter((x) => x.cue.startsWith('ui.')).map((x) => x.clip);
      const core = all.filter((x) => x.clip.file.startsWith('core/')).map((x) => x.clip);
      const more = all.filter((x) => x.clip.file.startsWith('more/')).map((x) => x.clip);
      const first = this.loadAll(taps).then(() => this.loadAll(core));
      // The rest comes after what a duel needs, and the tune of the title before the rest.
      void first.then(() => this.loadAll([...(bank['music.menu'] ?? []), ...(bank['ambience.town'] ?? [])], 1)).then(() => this.loadAll(more, 2)).catch(() => {});
      await Promise.race([first, new Promise((r) => setTimeout(r, 2000))]);
    })().catch(() => {}));
  }
  /** Some decoders hand over the silence an MP3 begins with, some do not. The length gives it away. */
  private lead(clip: Clip, buffer: AudioBuffer): number {
    const extra = buffer.duration - clip.seconds - (clip.loop ? LAP : 0);
    const pad = 1105 / clip.rate;
    return extra > pad * 0.9 ? pad : 0;
  }

  /* ------------------------------------------------------------ single sounds */

  play(cue: Cue, options: PlayOptions = {}): void {
    if (options.delay && options.delay > 0) { this.waiting.push({ cue, options, left: options.delay }); this.tick(); return; }
    this.guard(() => {
      const clips = bank[cue];
      if (!clips?.length || !this.desk() || this.away) return;
      let i = Math.floor(Math.random() * clips.length);
      if (clips.length > 1 && i === this.lastTake.get(cue)) i = (i + 1) % clips.length;
      this.lastTake.set(cue, i);
      const clip = clips[i] as Clip;
      const buffer = this.ready.get(clip.file);
      if (buffer) this.start(cue, clip, buffer, options);
      else {
        // A little late is fine, too late is worse than never.
        const asked = performance.now();
        void this.load(clip).then((b) => { if (b && performance.now() - asked < (rank(cue) >= 2 ? 250 : 120)) this.guard(() => this.start(cue, clip, b, options)); });
      }
    });
  }
  private start(cue: Cue, clip: Clip, buffer: AudioBuffer, o: PlayOptions): void {
    const { ctx, street, self } = this.rig as Rig;
    // Before the first tap nothing can be heard, and nothing should pile up for it.
    if (ctx.state !== 'running') return;
    const mineOnly = mine(cue);
    this.makeRoom(cue);
    const now = ctx.currentTime;
    const loose = tuned(cue) ? 0 : 0.035;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const rate = (o.rate ?? 1) * (1 + (Math.random() * 2 - 1) * loose);
    const out = ctx.createGain();
    out.gain.value = clip.gain * (o.volume ?? 1) * (1 - Math.random() * (loose ? 0.12 : 0));
    let last: AudioNode = out;
    if (o.far) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lerp(16000, 2600, clamp(o.far)); f.Q.value = 0.4; last.connect(f); last = f; }
    if ((o.pan || o.panTo !== undefined) && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(o.pan ?? 0, -1, 1);
      if (o.panTo !== undefined) { p.pan.setValueAtTime(clamp(o.pan ?? 0, -1, 1), now); p.pan.linearRampToValueAtTime(clamp(o.panTo, -1, 1), now + Math.min(0.35, clip.seconds)); }
      last.connect(p); last = p;
    }
    last.connect(mineOnly ? self : street);
    src.connect(out);
    const v: Voiced = { cue, rank: rank(cue), at: now, src, out, rate, slows: !mineOnly };
    src.playbackRate.value = rate * (v.slows ? this.pace() : 1);
    src.onended = () => { this.active.delete(v); src.disconnect(); out.disconnect(); last.disconnect(); };
    src.start(now, this.lead(clip, buffer));
    this.active.add(v);
    this.wakeThePlace(cue, o);
  }
  /** After a shot: what the place says to it, and everything else going quiet for a moment. */
  private wakeThePlace(cue: Cue, o: PlayOptions): void {
    if (cue.startsWith('shot.')) {
      const [loud, pitch] = REPORT[cue.slice(5) as Voice];
      this.press(0.16, 0.4, 0.8);
      this.play(`answer.${PLACES[this.wanted.ambience ?? 'town'].answer}`, { volume: loud * (o.volume ?? 1), rate: pitch, pan: (o.pan ?? 0) * 0.3 });
    } else if (cue.startsWith('signal.') && (o.volume ?? 1) > 0.6) this.press(0.35, 0.5, 0.5);
    else if (cue === 'panel') this.press(0.1, 0.9, 0.9);
    else if (/^(victory|defeat|draw-game|boss-|legend|territory|loot\.(epic|legendary|boss))/.test(cue)) this.press(0.35, 2, 1.1);
  }
  /** Music and air step back to `to`, stay there for `hold` seconds, and come back over about `back`. */
  private press(to: number, hold: number, back: number): void {
    const { rig, airDuck } = this;
    if (!rig || !airDuck) return;
    const now = rig.ctx.currentTime;
    for (const p of [rig.duck.gain, airDuck.gain]) { p.cancelScheduledValues(now); p.setTargetAtTime(to, now, 0.008); p.setTargetAtTime(1, now + hold, back); }
  }
  private makeRoom(cue: string): void {
    const same = [...this.active].filter((v) => v.cue === cue).sort((a, b) => a.at - b.at);
    if (same.length >= 4) this.drop(same[0] as Voiced);
    if (this.active.size < VOICES) return;
    const weakest = [...this.active].sort((a, b) => a.rank - b.rank || a.at - b.at)[0];
    if (weakest) this.drop(weakest);
  }
  private drop(v: Voiced, time = 0.008): void {
    this.active.delete(v);
    this.guard(() => { this.glide(v.out.gain, 0, time); v.src.stop((this.rig as Rig).ctx.currentTime + time * 6); });
  }
  /** Ends every sounding take of a cue: the tension stops when the bell rings. */
  hush(cue: Cue, time = 0.02): void { for (const v of [...this.active]) if (v.cue === cue) this.drop(v, time); }

  /** Delays are lived through in the duel's time, so they are counted, not scheduled. */
  private ticking = false;
  private tick(): void {
    if (this.ticking) return;
    this.ticking = true;
    let was = performance.now();
    const go = () => {
      const now = performance.now();
      const dt = this.away ? 0 : Math.min(0.1, (now - was) / 1000) * (now - this.slowSince < 400 ? this.scale : 1);
      was = now;
      const due = this.waiting.filter((w) => (w.left -= dt) <= 0);
      for (const w of due) { this.waiting.splice(this.waiting.indexOf(w), 1); this.play(w.cue, { ...w.options, delay: 0 }); }
      if (this.waiting.length) setTimeout(go, 12); else this.ticking = false;
    };
    setTimeout(go, 12);
  }

  /* ------------------------------------------------------------------- loops */

  ambience(id: AmbienceId | null, fade = 1.4): void {
    if (this.wanted.ambience === id) return;
    this.wanted.ambience = id;
    this.guard(() => {
      if (id) { const p = PLACES[id]; void this.loadAll([...(bank[`answer.${p.answer}`] ?? []), ...(bank[`signal.${p.eve}`] ?? []), ...(bank[`eve.${p.eve}`] ?? [])], 2); }
      this.change('ambience', id ? `ambience.${id}` : null, fade);
      this.happen();
    });
  }
  music(id: MusicId | null, fade = 1.2): void {
    if (this.wanted.music === id) return;
    this.wanted.music = id;
    this.guard(() => {
      let real = id;
      while (real && !bank[`music.${real}`]) real = STAND_IN[real] ?? null;
      this.change('music', real ? `music.${real}` : null, fade);
      this.moody(0.3);
    });
  }
  private change(kind: 'music' | 'ambience', key: string | null, fade: number): void {
    const old = this.decks[kind];
    if (old && old.id === key) return;
    if (old) {
      this.decks[kind] = null;
      this.glide(old.out.gain, 0, fade / 3);
      const end = (this.rig as Rig).ctx.currentTime + fade * 1.7;
      for (const s of old.srcs) this.guard(() => s.stop(end));
      // The title's tune and the first street stay in memory; the rest is large and easily fetched again.
      if (!/^(music\.(menu|duel)|ambience\.town)$/.test(old.id)) setTimeout(() => { if (this.decks[kind]?.id !== old.id) for (const f of old.files) this.ready.delete(f); }, fade * 1700 + 300);
    }
    const clip = key ? bank[key]?.[0] : undefined;
    if (!key || !clip || !this.desk()) return;
    const close = bank[`${key}-near`]?.[0];
    const still = () => (kind === 'music' ? this.playing() : this.wanted.ambience && `ambience.${this.wanted.ambience}`) === key;
    void Promise.all([this.load(clip), close ? this.load(close) : null]).then(([a, b]) => { if (a && still() && this.decks[kind]?.id !== key) this.guard(() => { this.decks[kind] = this.spin(kind, key, [clip, close], [a, b], fade); this.moody(0.3); }); });
  }
  private playing(): string | null {
    let real = this.wanted.music;
    while (real && !bank[`music.${real}`]) real = STAND_IN[real] ?? null;
    return real && `music.${real}`;
  }
  /** Starts a loop. The file is a little longer than one round and the same everywhere one round apart, so any seam inside it is silent. */
  private spin(kind: 'music' | 'ambience', id: string, clips: (Clip | undefined)[], buffers: (AudioBuffer | null)[], fade: number): Deck {
    const { ctx, air, band } = this.rig as Rig;
    const now = ctx.currentTime + 0.03;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.gain.setTargetAtTime(1, now, Math.max(0.02, fade / 3));
    out.connect(kind === 'music' ? band : air);
    const srcs: AudioBufferSourceNode[] = [];
    let near: GainNode | null = null;
    clips.forEach((clip, i) => {
      const buffer = buffers[i];
      if (!clip || !buffer) return;
      const g = ctx.createGain();
      g.gain.value = i ? 0 : clip.gain;
      g.connect(out);
      if (i) near = g;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const lead = this.lead(clip, buffer);
      this.join(buffer, lead + SEAM, clip.loop ?? clip.seconds);
      src.loopStart = lead + SEAM;
      src.loopEnd = lead + SEAM + (clip.loop ?? clip.seconds);
      src.connect(g);
      src.playbackRate.value = this.drag(kind);
      src.start(now, lead);
      if (i === 0) src.onended = () => { out.disconnect(); };
      srcs.push(src);
    });
    return { id, files: clips.filter((c): c is Clip => Boolean(c)).map((c) => c.file), srcs, out, near };
  }

  /** The encoder never draws the same noise twice, so the last moments before the seam are blended into what comes before the first. */
  private readonly joined = new WeakSet<AudioBuffer>();
  private join(buffer: AudioBuffer, from: number, round: number): void {
    if (this.joined.has(buffer)) return;
    this.joined.add(buffer);
    const a = Math.round(from * buffer.sampleRate);
    const b = Math.round((from + round) * buffer.sampleRate);
    const n = Math.min(a, Math.round(0.045 * buffer.sampleRate));
    for (let c = 0; c < buffer.numberOfChannels; c++) { const d = buffer.getChannelData(c); for (let i = 1; i <= n; i++) { const w = 1 - (i - 1) / n; d[b - i] = (d[b - i] as number) * (1 - w) + (d[a - i] as number) * w; } }
  }

  /** Now and then something happens by itself. */
  private nextThing: ReturnType<typeof setTimeout> | null = null;
  private happen(): void {
    if (this.nextThing) clearTimeout(this.nextThing);
    if (!this.wanted.ambience) return;
    this.nextThing = setTimeout(() => {
      const id = this.wanted.ambience;
      if (id && !this.tension && this.scale > 0.9 && !this.away) {
        const list = PLACES[id].now;
        this.play(list[Math.floor(Math.random() * list.length)] as Cue, { volume: 0.35 + Math.random() * 0.4, pan: Math.random() * 1.6 - 0.8, far: 0.4 + Math.random() * 0.4 });
      }
      this.happen();
    }, 9000 + Math.random() * 17000);
  }

  /* --------------------------------------------------------- tension and time */

  /** Told about every change, so that src/duel/sound.ts can place the creak of the bell rope. */
  onTension: ((v: number) => void) | null = null;
  setTension(v: number): void {
    const t = clamp(v);
    this.guard(() => {
      if (t > 0) this.heart(t);
      if (Math.abs(t - this.tension) > 0.015 || (t === 0 && this.tension !== 0) || (t === 1 && this.tension !== 1)) { this.tension = t; this.moody(t === 0 ? 0.35 : 0.08); }
      this.onTension?.(t);
    });
  }
  private moody(time: number): void {
    const { rig, tension: t } = this;
    if (!rig) return;
    const duel = this.decks.music?.id === 'music.duel';
    this.glide(rig.air.gain, lerp(1, 0.1, t ** 0.7), time);
    this.glide(rig.airLid.frequency, 19000 * (500 / 19000) ** t, time);
    // The duel's own music comes closer; everybody else's band stops playing.
    this.glide(rig.band.gain, duel ? 1 : lerp(1, 0.22, t ** 0.6), time);
    if (this.decks.music?.near) this.glide(this.decks.music.near.gain, (bank['music.duel-near']?.[0]?.gain ?? 0) * smoothstep(t), time);
  }
  private heart(t: number): void {
    const ctx = this.rig?.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now < this.nextBeat) return;
    this.nextBeat = now + lerp(0.72, 0.42, t);
    this.play('heartbeat', { volume: 0.35 + 0.5 * t, rate: 1 + 0.08 * t });
  }

  timeScale(): number { return this.scale; }
  /** How far down everything goes in slow motion: about an octave at the slowest, never into mud. */
  private pace(): number { return this.scale > 0.98 ? 1 : 0.42 + 0.58 * this.scale ** 0.7; }
  private drag(kind: 'music' | 'ambience'): number { return lerp(1, this.pace(), kind === 'music' ? 0.55 : 0.8); }
  setTimeScale(v: number): void {
    const s = clamp(v, 0.02, 1);
    if (s < 0.98) this.slowSince = performance.now();
    if (Math.abs(s - this.scale) < 0.012 && !(s === 1 && this.scale !== 1)) return;
    this.scale = s;
    this.guard(() => {
      const { rig } = this;
      if (!rig) return;
      // One breath in and one out, however much the hour stumbles on the way.
      const now = performance.now();
      if (!this.dragging && s <= 0.5) { this.dragging = true; if (now - this.dragged > 1500) { this.dragged = now; this.play('slowmo-in'); } }
      else if (this.dragging && s >= 0.7) { this.dragging = false; if (now - this.dragged > 500) this.play('slowmo-out'); }
      const pace = this.pace();
      const open = s > 0.98 ? 19000 : 700 * (19000 / 700) ** clamp((s - 0.05) / 0.95) ** 0.8;
      this.glide(rig.street.frequency, open, 0.05);
      this.glide(rig.musicLid.frequency, open, 0.05);
      for (const a of this.active) if (a.slows) this.glide(a.src.playbackRate, a.rate * pace, 0.05);
      for (const kind of ['music', 'ambience'] as const) for (const src of this.decks[kind]?.srcs ?? []) this.glide(src.playbackRate, this.drag(kind), 0.06);
    });
  }

  /** For the lab and the tests. */
  report(): { state: string; loaded: number; voices: number; music: string | null; ambience: string | null; rate: number } {
    return { state: this.rig?.ctx.state ?? 'none', loaded: this.ready.size, voices: this.active.size, music: this.decks.music?.id ?? null, ambience: this.decks.ambience?.id ?? null, rate: this.rig?.ctx.sampleRate ?? 0 };
  }
  /** Listens in at the last wire, for measuring. */
  tap(node: (ctx: AudioContext) => AudioNode): void { const rig = this.desk(); if (rig) rig.last.connect(node(rig.ctx)); }
}
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

export const ears = new Ears();
export const audio: AudioApi = ears;
/** Where the duel takes place, as far as sound is concerned. */
export const placeNow = (): AmbienceId => ears['wanted'].ambience ?? 'town';
export const CLIPS: Readonly<Record<string, readonly Clip[] | undefined>> = bank;
export type { AmbienceId, Cue, MusicId } from './cues';
