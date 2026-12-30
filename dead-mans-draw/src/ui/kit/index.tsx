/** The interface's own parts. What they look like is in kit.css, how they were painted in lab/ui.bake.ts, how they feel in press.ts. */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Cue } from '../../audio/cues';
import { back } from '../../app/router';
import { itemPicture, portrait, type PortraitOptions } from '../../character/pictures';
import { gunPicture } from '../../character/guns';
import { viewport } from '../../stage/viewport';
import type { Appearance } from '../../types/appearance';
import type { Rarity } from '../../types/common';
import type { WeaponLook } from '../../types/weapons';
import { sprite } from '../art/textures';
import { star } from '../art/craft';
import { curve } from '../../art/pen';
import './kit.css';

export { Surface } from './Surface';
export { ask, hushTip, tip, toast } from './say';
export { buzz } from './press';
export { sprite };

interface Pressable { onClick?: (e: MouseEvent) => void; children?: ComponentChildren; class?: string; style?: string; disabled?: boolean; cue?: Cue | 'none'; label?: string }
const press = ({ onClick, class: cls = '', style, disabled, cue, label }: Pressable, own: string) => ({
  type: 'button' as const, 'data-press': true, class: `${own} ${cls}`, ...(cue ? { 'data-cue': cue } : {}),
  ...(style ? { style } : {}), ...(disabled ? { 'aria-disabled': true } : {}), ...(label ? { 'aria-label': label } : {}), ...(onClick ? { onClick } : {}),
});

/** Brass: the thing to press. Iron: the other thing. */
export const Plate = (p: Pressable & { iron?: boolean; big?: boolean }) => <button {...press(p, `plate ${p.iron ? 'iron' : ''} ${p.big ? 'big' : ''}`)}>{p.children}</button>;
export const Sign = (p: Pressable & { point?: 'left' | 'right'; fresh?: boolean }) => <button {...press(p, `sign ${p.point ?? ''}`)}>{p.children}{p.fresh && <img class="star" src={sprite('mark-epic')} alt="Something new" />}</button>;
export const Round = (p: Pressable & { brass?: boolean }) => <button {...press(p, `round ${p.brass ? 'brass' : ''}`)}>{p.children}</button>;
export const Tag = (p: Pressable & { on?: boolean }) => <button {...press({ cue: 'ui.tab', ...p }, `tag ${p.on ? 'on' : ''}`)} aria-pressed={p.on ?? false}>{p.children}</button>;
export const Bare = (p: Pressable & { pressed?: boolean }) => <button {...press(p, 'bare')} {...(p.pressed === undefined ? {} : { 'aria-pressed': p.pressed })}>{p.children}</button>;
export const Ticket = (p: Pressable) => <button {...press(p, 'ticket')}>{p.children}</button>;
export const Back = ({ onClick = back, children = 'Back', class: cls }: Pressable) => <button {...press({ onClick, cue: 'ui.back', ...(cls ? { class: cls } : {}) }, 'back')}><img src={sprite('hand')} alt="" />{children}</button>;

const count = new Intl.NumberFormat('en-US');
export const number = (n: number): string => count.format(Math.round(n));
export const Coins = ({ n, sign }: { n: number; sign?: boolean }) => <span class="coins"><img src={sprite('coin')} alt="" />{sign && n > 0 ? '+' : ''}{number(n)}<span class="sr"> coins</span></span>;

const starPath = `M${curve(star(10, 10.6, 9.6, 0.46)).pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}Z`;
export const Stars = ({ n, of = 5, color = 'var(--brass-lit)' }: { n: number; of?: number; color?: string }) => (
  <span class="stars" role="img" aria-label={`${n} of ${of} stars`}>
    {Array.from({ length: of }, (_, i) => <svg key={i} viewBox="0 0 20 20" aria-hidden="true"><path d={starPath} fill={i < n ? color : 'none'} stroke={i < n ? 'var(--ink)' : color} stroke-width={i < n ? 2.2 : 1.4} stroke-opacity={i < n ? 1 : 0.6} stroke-linejoin="round" paint-order="stroke" /></svg>)}
  </span>
);
export const RARITY: Record<Rarity, string> = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', boss: 'One of a kind' };
/** What holds a thing to the wall says what it is worth. */
export const Mark = ({ rarity }: { rarity: Rarity }) => <img class="mark" src={sprite(`mark-${rarity}`)} alt={RARITY[rarity]} />;

/** `than` marks what you have now: brighter notches are gained, hollow ones lost. */
export function Gauge({ value, than, label }: { value: number; than?: number; label: string }) {
  const base = than === undefined ? value : Math.min(value, than);
  const cut = (from: number, to: number) => `clip-path:inset(-10% ${100 - to}% -10% ${from}%)`;
  return (
    <div class="gauge" role="img" aria-label={`${label} ${Math.round(value)}${than === undefined || than === value ? '' : `, yours ${Math.round(than)}`}`}>
      <i class="cut" /><i class="full" style={cut(0, base)} />
      {than !== undefined && value > than && <i class="more" style={cut(than, value)} />}
      {than !== undefined && value < than && <i class="less" style={cut(value, than)} />}
      {than !== undefined && than !== value && <i class="at" style={`left:${than}%`} />}
    </div>
  );
}

/* ------------------------------------------------------------------ pictures */

/** Shows a canvas that takes a moment to paint. The painters keep and share their canvases, so this one is a copy. */
export function Painted({ paint, id, class: cls = '', style, label }: { paint(): Promise<HTMLCanvasElement>; id: string; class?: string; style?: string; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    let live = true;
    paint().then((from) => {
      const to = ref.current;
      if (!live || !to) return;
      to.width = from.width;
      to.height = from.height;
      to.getContext('2d')?.drawImage(from, 0, 0);
      setDone(true);
    }).catch((e: unknown) => console.error('A picture could not be painted', id, e));
    return () => { live = false; };
  }, [id]);
  return <canvas ref={ref} class={`painted ${done ? 'done' : ''} ${cls}`} style={style} {...(label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true })} />;
}
/** rem to whole CSS pixels at the present size of the game. */
export const px = (rem: number): number => Math.round(rem * 16 * viewport.get().scale);
const box = (w: number, h: number): string => `width:${w}rem;height:${h}rem`;
interface Shown { class?: string; label?: string }
const rest = ({ class: cls, label }: Shown) => ({ ...(cls ? { class: cls } : {}), ...(label ? { label } : {}) });

export const Item = ({ id, size, ...o }: { id: string; size: number } & Shown) => <Painted id={`${id}@${px(size)}`} paint={() => itemPicture(id, px(size))} style={box(size, size)} {...rest(o)} />;
export const Gun = ({ look, w, h, ...o }: { look: WeaponLook; w: number; h: number } & Shown) => <Painted id={`${JSON.stringify(look)}@${px(w)}`} paint={() => gunPicture(look, px(w), px(h))} style={box(w, h)} {...rest(o)} />;
export const Portrait = ({ who, w, h, class: cls, label, ...o }: { who: Appearance; w: number; h: number } & Shown & Omit<PortraitOptions, 'w' | 'h'>) => <Painted id={`${JSON.stringify(who)}/${JSON.stringify(o)}@${px(w)}`} paint={() => portrait(who, { ...o, w: px(w), h: px(h) })} style={box(w, h)} {...rest({ ...(cls ? { class: cls } : {}), ...(label ? { label } : {}) })} />;
