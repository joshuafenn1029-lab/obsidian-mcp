/** A stranger signs the hotel register. Everything written here is worn by the figure on the left at once. */
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { figureGesture, frameFigure } from '../../app/backdrop';
import { finishArrival } from '../../app/flow';
import { FACES, HAIR_COLORS, SKIN_TONES, type Swatch } from '../../character/palette';
import { freshSeed, Rng } from '../../core/rng';
import { systems } from '../../systems';
import type { BodyType, Build, Slot } from '../../types/appearance';
import { useStore } from '../hooks';
import { Bare, Plate, Round, sprite, Surface, Tag } from '../kit';
import './looks.css';

const FIRST: Record<BodyType, string[]> = {
  male: ['Amos', 'Eli', 'Jonah', 'Wade', 'Orin', 'Cyrus', 'Abel', 'Virgil', 'Tobias', 'Hollis', 'Ezra', 'Clem'],
  female: ['Josie', 'Ada', 'Ruth', 'Etta', 'Mabel', 'Cora', 'Willa', 'Hester', 'Lottie', 'Dinah', 'Opal', 'June'],
};
const LAST = ['Marsh', 'Hale', 'Pruitt', 'Sorrel', 'Tull', 'Garrity', 'Voss', 'Larkin', 'Beecham', 'Quill', 'Rusk', 'Hatch', 'Dillard', 'Stroud', 'Crane', 'Mercer'];
const suggest = (body: BodyType): string => { const r = new Rng(freshSeed()); return `${r.pick(FIRST[body])} ${r.pick(LAST)}`; };

export const Swatches = ({ of, at, pick, label }: { of: readonly Swatch[]; at: number; pick(i: number): void; label: string }) => (
  <div class="swatches" role="group" aria-label={label}>{of.map((s, i) => <Bare key={s.name} label={s.name} pressed={i === at} cue="ui.tab" class={`swatch ${i === at ? 'on' : ''}`} onClick={() => pick(i)}><i style={`background:${s.color}`} /></Bare>)}</div>
);
export const Stepper = ({ text, step, label }: { text: string; step(by: 1 | -1): void; label: string }) => (
  <div class="stepper" role="group" aria-label={label}><Bare class="turn" label={`${label}: the one before`} cue="ui.page" onClick={() => step(-1)}><img src={sprite('hand')} alt="" /></Bare><span aria-live="polite">{text}</span><Bare class="turn right" label={`${label}: the next one`} cue="ui.page" onClick={() => step(1)}><img src={sprite('hand')} alt="" /></Bare></div>
);
/** Body, build, face, skin and hair. The same lines in the register and in the shaving mirror. */
export function Looks({ children }: { children?: ComponentChildren }) {
  const a = useStore(systems.profile, (p) => p.appearance);
  const faces = FACES[a.body];
  const cuts = (slot: Slot) => systems.items(slot).filter((v) => v.owned && v.fits);
  const turn = (slot: Slot, by: 1 | -1, bare: boolean) => {
    const all = [...(bare ? [null] : []), ...cuts(slot).map((v) => v.item.id)];
    const at = all.indexOf(a.items[slot] ?? null);
    const next = all[(at + by + all.length) % all.length];
    if (next) systems.wear(next); else systems.takeOff(slot);
  };
  const worn = (slot: Slot) => cuts(slot).find((v) => v.item.id === a.items[slot])?.item.name;
  const builds: [Build, string][] = [['lean', 'Lean'], ['average', 'Average'], ['heavy', 'Heavy']];
  return (
    <div class="looks">
      <div class="line"><b>I am</b><Tag on={a.body === 'male'} onClick={() => systems.setLooks({ body: 'male' })}>A man</Tag><Tag on={a.body === 'female'} onClick={() => systems.setLooks({ body: 'female' })}>A woman</Tag></div>
      <div class="line"><b>Build</b>{builds.map(([id, name]) => <Tag key={id} on={a.build === id} onClick={() => systems.setLooks({ build: id })}>{name}</Tag>)}</div>
      <div class="line"><b>Face</b><Stepper label="Face" text={faces[a.face]?.name ?? ''} step={(by) => systems.setLooks({ face: (a.face + by + faces.length) % faces.length })} />{a.body === 'male' && <Stepper label="Beard" text={worn('facialHair') ?? 'No beard'} step={(by) => turn('facialHair', by, true)} />}</div>
      <div class="line"><b>Skin</b><Swatches label="Skin" of={SKIN_TONES} at={a.skin} pick={(skin) => systems.setLooks({ skin })} /></div>
      <div class="line"><b>Hair</b><Swatches label="Hair colour" of={HAIR_COLORS} at={a.hairColor} pick={(hairColor) => systems.setLooks({ hairColor })} /></div>
      <div class="line"><b>Cut</b><Stepper label="Haircut" text={worn('hair') ?? 'None'} step={(by) => turn('hair', by, false)} />{children}</div>
    </div>
  );
}
export function Arrival() {
  const body = useStore(systems.profile, (p) => p.appearance.body);
  const first = useMemo(() => suggest(body), []);
  const [name, setName] = useState(first);
  const [mine, setMine] = useState(false);
  useEffect(() => { frameFigure('closeup'); return () => frameFigure('menu'); }, []);
  // A suggested name follows the person; one somebody typed stays.
  useEffect(() => { if (!mine) setName(suggest(body)); }, [body]);
  const sign = () => { systems.setName(name.trim() || suggest(body)); figureGesture('tip-hat'); finishArrival(); };
  return (
    <div class="screen arrival">
      <Surface kind="ledger" ruled={26} spine="left" seed={8} class="register on-paper in-slide">
        <h1 class="show">Dustwater Hotel</h1>
        <p class="soft">Sign the register. Nobody checks.</p>
        <div class="sign-here"><label for="dmd-name">Name</label><input id="dmd-name" class="note" value={name} maxLength={20} spellcheck={false} autocomplete="off" autocapitalize="words" enterkeyhint="done" onFocus={(e) => e.currentTarget.select()} onInput={(e) => { setMine(true); setName(e.currentTarget.value); }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /><Round label="Another name" cue="ui.page" onClick={() => { setMine(false); setName(suggest(body)); }}><img src={sprite('dice')} alt="" /></Round></div>
        <Looks><Plate class="sign-in" onClick={sign}>Sign in</Plate></Looks>
      </Surface>
    </div>
  );
}
