/** Who hangs where. All lengths in rem. The wall is a strip with a lantern every so often; nothing is nailed where a lantern hangs. */
import { territoryById } from '../../content/world';
import { hashSeed } from '../../core/rng';
import { TERRITORY_IDS } from '../../types/common';
import type { PosterView } from '../../types/systems';
import { cutOf, SHAPE } from './poster';

export type Pin = { x: number; y: number; w: number; tilt: number } & ({ is: 'poster'; view: PosterView } | { is: 'sign'; id: string; text: string; sub: string } | { is: 'own' } | { is: 'job'; index: number } | { is: 'tally' });
export interface Wall { pins: Pin[]; width: number; /** Middle of your own poster: where the wall opens. */ home: number; lamps: number[]; /** Shift of the painted planks, so that their pools of light sit under the lanterns. */ shift: number }

const big = (v: PosterView): boolean => { const c = cutOf(v); return c === 'boss' || c === 'grand'; };
/** Nobody hangs straight, and nobody moves when the wall is rebuilt. */
const crooked = (id: string, much = 2.6): number => ((hashSeed(id) % 1000) / 500 - 1) * much;

/** `h` is the height of the wall. `views` is everybody, or only those who fit the filter (`title` then says which). */
export function hang(views: PosterView[], h: number, title: string | null, jobs: number): Wall {
  const u = Math.min(1.4, h / 24.4);
  const pitch = h * 3;
  const pins: Pin[] = [];
  let x = 0;
  /** Steps over a lantern when something `w` wide would hang behind it. Your own poster is at 0, under the first one. */
  const clear = (w: number): void => { const at = Math.round((x + w / 2) / pitch) * pitch; if (title === null && x < at + 1.9 * u && x + w > at - 1.9 * u) x = at + 2.1 * u; };
  const cluster = (id: string, text: string, sub: string, list: PosterView[]): void => {
    const lords = list.filter(big);
    const rest = list.filter((v) => !big(v));
    const signW = Math.max(9.5, text.length * 0.72 + 4.4) * u;
    clear(signW);
    pins.push({ is: 'sign', id, text, sub, x, y: 2.5 * u, w: signW, tilt: crooked(id, 1.4) });
    lords.forEach((view, i) => {
      if (i) clear(12.4 * u);
      const w = (view.kind === 'boss' ? 12.2 : 11.2) * u;
      pins.push({ is: 'poster', view, x: i ? x : x + Math.max(0, (signW - w) / 2), y: h - w * SHAPE - (i === 0 ? 0.8 : i % 2 ? 3.6 : 1) * u, w, tilt: crooked(view.id, 1.8) });
      x += (i ? w : Math.max(signW, w)) + 0.7 * u;
    });
    // Nobody important among them: the sign gets a place of its own instead of hanging over a boss.
    if (!lords.length) x += signW + 0.6 * u;
    const w = 7.15 * u;
    // Two rows, the lower one half a step to the side, like shingles.
    for (let i = 0; i < rest.length; i += 2) {
      clear(w + 1.2 * u);
      [rest[i], rest[i + 1]].forEach((view, row) => {
        if (view) pins.push({ is: 'poster', view, x: x + (row ? 1.1 * u : 0) + crooked(`${view.id}x`, 0.22), y: (row ? h - w * SHAPE - 0.5 * u : 3.5 * u) + crooked(`${view.id}y`, 0.2), w, tilt: crooked(view.id) });
      });
      x += w + 0.5 * u;
    }
    x += 3.4 * u;
  };
  if (title !== null) {
    x = 2.4 * u;
    cluster('filter', title, `${views.length} on the wall`, views);
    return { pins, width: x + 1, home: 0, lamps: [], shift: 0 };
  }
  // To the right of your own face: how you stand, then the road, town by town.
  pins.push({ is: 'own', x: -6.4 * u, y: h - 12.8 * u * SHAPE - 0.7 * u, w: 12.8 * u, tilt: -1.2 });
  x = 7.6 * u;
  pins.push({ is: 'tally', x, y: 7 * u, w: 10.4 * u, tilt: 1.6 });
  x += 13 * u;
  for (const id of TERRITORY_IDS) {
    const list = views.filter((v) => v.kind !== 'legendary' && v.territory === id);
    const locals = list.filter((v) => v.kind !== 'drifter');
    cluster(id, territoryById(id).name, `${locals.filter((v) => v.profile).length} of ${locals.length} met`, list);
  }
  const right = x;
  // To the left: paid work, and further off the people out of campfire stories.
  x = -18.8 * u;
  for (let i = 0; i < jobs; i++) pins.push({ is: 'job', index: i, x: x + (i % 2 ? 0.9 : 0) * u, y: (3.4 + i * 6.95) * u, w: 10.6 * u, tilt: crooked(`job${i}`, 1.8) });
  const legends = views.filter((v) => v.kind === 'legendary');
  if (legends.length) {
    const end = x - 3 * u;
    // How long the row gets depends on the lanterns it steps over, so it is hung again until it ends beside the jobs.
    let from = end - legends.length * 11.9 * u - 4 * u;
    for (let k = 0; k < 8; k++) {
      const n = pins.length;
      x = from;
      cluster('legends', 'Campfire stories', `${legends.filter((v) => v.profile).length} of ${legends.length} seen`, legends);
      const over = x - 3.4 * u - end;
      if (over <= 0.2 || k === 7) break;
      pins.length = n;
      from -= over;
    }
  }
  const left = Math.min(...pins.map((p) => p.x)) - 2 * u;
  for (const p of pins) p.x -= left;
  const home = -left;
  const width = right - left;
  const lamps: number[] = [];
  for (let l = home % pitch; l < width; l += pitch) lamps.push(l);
  return { pins, width, home, lamps, shift: home - pitch / 2 };
}
