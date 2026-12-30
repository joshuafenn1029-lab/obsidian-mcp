/** The whole frontier on one sheet: nine names, one road. */
import { useEffect, useState } from 'preact/hooks';
import { frameFigure } from '../../app/backdrop';
import { go } from '../../app/router';
import { audio } from '../../audio';
import { TERRITORIES } from '../../content/world';
import { systems } from '../../systems';
import type { TerritoryId } from '../../types/common';
import { artUrl, loadTexture } from '../art/textures';
import { Back, Bare, sprite, Surface, toast } from '../kit';
import { roadAhead } from './Menu';
import './map.css';

type Spots = Record<TerritoryId, [number, number]>;
/** Until the painted map says better. */
const DRAWN: Spots = { dustwater: [0.13, 0.72], 'broken-bit': [0.27, 0.46], 'cinder-gorge': [0.2, 0.2], 'crooked-ace': [0.42, 0.24], 'perdition-line': [0.49, 0.58], 'black-vein': [0.36, 0.82], 'hangmans-timber': [0.67, 0.8], 'hollow-creek': [0.73, 0.44], 'last-mile': [0.88, 0.2] };
let spots: Spots = DRAWN;
let painted = false;
type Places = Partial<Record<TerritoryId, { x: number; y: number } | [number, number]>>;
async function survey(): Promise<void> {
  const [img, file] = await Promise.all([loadTexture('map'), fetch(artUrl('map.json')).then((r) => r.json() as Promise<Places & { territories?: Places }>).catch(() => null)]);
  painted = Boolean(img);
  if (!img || !file) return;
  const all = file.territories ?? file;
  spots = Object.fromEntries(TERRITORIES.map(({ id }) => { const at = all[id]; return [id, Array.isArray(at) ? at : at ? [at.x, at.y] : DRAWN[id]]; })) as Spots;
}
export function MapScreen() {
  const [, redraw] = useState(0);
  useEffect(() => { frameFigure('away'); audio.music('map'); void survey().then(() => redraw(1)); return () => { audio.music('menu'); }; }, []);
  const all = systems.territories();
  const ahead = roadAhead();
  const leg = (a: TerritoryId, b: TerritoryId, i: number): string => { const [x0, y0] = spots[a]; const [x1, y1] = spots[b]; const bow = i % 2 ? 0.05 : -0.05; return `M${x0 * 1000} ${y0 * 460}Q${((x0 + x1) / 2 + bow) * 1000} ${((y0 + y1) / 2 + bow) * 460} ${x1 * 1000} ${y1 * 460}`; };
  return (
    <div class="screen map">
      <div class="veil" />
      <Surface kind="old" seed={17} rough={1.2} class="chart on-paper in-slide">
        {painted && <div class="painted-map" style={`background-image:url(${artUrl('map.webp')})`} />}
        <svg viewBox="0 0 1000 460" preserveAspectRatio="none" aria-hidden="true">{all.slice(1).map((t, i) => <path key={t.def.id} d={leg((all[i] as typeof t).def.id, t.def.id, i)} class={t.open ? 'ridden' : ''} />)}</svg>
        {all.map((t) => {
          const [x, y] = spots[t.def.id];
          const now = ahead?.def.id === t.def.id;
          return (
            <Bare key={t.def.id} class={`town ${t.open ? '' : 'shut'} ${now ? 'now' : ''}`} style={`left:${x * 100}%;top:${y * 100}%`} cue={t.open ? 'ui.pin' : 'ui.deny'} label={`${t.def.name}${t.open ? '' : `, closed. ${t.lock ?? ''}`}`} onClick={() => (t.open ? go({ at: 'territory', id: t.def.id }) : toast(t.lock ?? 'The road does not go there yet.', 'lock'))}>
              <img src={sprite(!t.open ? 'lock' : t.bossBeaten ? 'seal-tick' : t.bossReady ? 'seal-skull' : 'mark-epic')} alt="" />
              <span>{t.def.name}{now && <small>{t.bossReady ? 'The boss is waiting' : t.toBoss > 0 ? `${t.wins} of ${t.def.toBoss} wins` : t.def.tagline}</small>}</span>
            </Bare>
          );
        })}
      </Surface>
      <Back class="on-paper" />
    </div>
  );
}
