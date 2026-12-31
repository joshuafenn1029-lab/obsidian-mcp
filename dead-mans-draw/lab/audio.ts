/** Every sound in the game under a thumb, grouped, with the dials that change it. */
import { CLIPS, ears } from '../src/audio';
import type { AmbienceId, Cue, MusicId } from '../src/audio/cues';

const desk = document.getElementById('desk') as HTMLElement;
const state = document.getElementById('state') as HTMLElement;
const section = (title: string) => { const h = document.createElement('h2'); h.textContent = title; const row = document.createElement('div'); row.className = 'row'; desk.append(h, row); return row; };
const button = (row: HTMLElement, text: string, fn: (b: HTMLButtonElement) => void) => { const b = document.createElement('button'); b.textContent = text; b.onclick = () => { ears.unlock(); fn(b); }; row.append(b); return b; };
const only = (b: HTMLElement) => { const on = !b.classList.contains('on'); for (const x of b.parentElement?.children ?? []) x.classList.remove('on'); b.classList.toggle('on', on); return on; };

const dials = section('Dials');
const settings = { master: 1, music: 0.8, effects: 1, ambience: 0.8, mute: false, ignoreSilent: false };
const dial = (text: string, value: number, fn: (v: number) => void) => { const l = document.createElement('label'); l.textContent = text; const i = document.createElement('input'); i.type = 'range'; i.min = '0'; i.max = '1'; i.step = '0.01'; i.value = String(value); i.oninput = () => fn(Number(i.value)); l.append(i); dials.append(l); };
for (const k of ['master', 'effects', 'music', 'ambience'] as const) dial(k, settings[k], (v) => { settings[k] = v; ears.apply(settings); });
let tension = 0;
dial('tension', 0, (v) => { tension = v; if (!v) ears.setTension(0); });
dial('time', 1, (v) => ears.setTimeScale(v));
setInterval(() => { if (tension) ears.setTension(tension); const r = ears.report(); state.textContent = `${r.state}  ${r.rate} Hz  ${r.loaded} loaded  ${r.voices} sounding  ${r.music ?? 'no music'}  ${r.ambience ?? 'no place'}`; }, 60);
button(dials, 'Mute', (b) => { settings.mute = only(b); ears.apply(settings); });

const music = section('Music');
for (const id of ['menu', 'board', 'map', 'duel', 'boss', 'final', 'victory-lap'] as MusicId[]) button(music, id, (b) => ears.music(only(b) ? id : null));
const places = section('Places (they also decide how a shot is answered)');
for (const id of ['town', 'saloon', 'desert', 'forest', 'ghost', 'railroad', 'ranch', 'mine', 'grave', 'night'] as AmbienceId[]) button(places, id, (b) => ears.ambience(only(b) ? id : null));

const GROUPS: [string, RegExp][] = [
  ['Signals', /^(signal|triangle|foul|tension|heartbeat|nerve|slowmo|panel)/], ['The moment before', /^eve/], ['Shots', /^shot/], ['Hammers', /^cock/], ['Iron and leather', /^(draw$|holster|grip$|click|gun-|reload|cylinder)/],
  ['Hits', /^(hit|whizz|ricochet|after)/], ['People', /^(grunt|death|breath|laugh)/], ['Ground', /^(body|thud|knee|step|spur|cloth|hat)/], ['Tricks', /^trick/], ['Under the thumb', /^(ui|stamp|poster|coin|buy|tick)/],
  ['Told in notes', /^(victory|defeat|draw-game|boss|legend|territory|rank|achievement|unlock|upgrade)/], ['Loot', /^loot/], ['Practice', /^(bottle|can|target)/], ['By themselves', /^(crow|horse|coyote|owl|wind|train|thunder)/], ['What the place says', /^answer/],
];
const cues = Object.keys(CLIPS).filter((c) => !/^(music|ambience)\./.test(c));
for (const [title, test] of GROUPS) { const row = section(title); for (const c of cues.filter((x) => test.test(x))) button(row, `${c}${(CLIPS[c]?.length ?? 1) > 1 ? ` ×${CLIPS[c]?.length}` : ''}`, () => ears.play(c as Cue)); }

ears.apply(settings);
const w = window as unknown as { __ready: boolean; __ears: typeof ears; __clips: typeof CLIPS };
w.__ears = ears;
w.__clips = CLIPS;
void ears.prepare().then(() => { w.__ready = true; });
