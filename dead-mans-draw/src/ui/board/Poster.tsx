import { viewport } from '../../stage/viewport';
import type { PosterView } from '../../types/systems';
import { Painted } from '../kit';
import { known } from '../words';
import { poster, SHAPE, type OwnPoster } from './poster';

export const posterLabel = (v: PosterView): string => (v.profile ? `Wanted: ${known(v.profile)}, ${v.stars} of 5 stars, ${v.bounty} dollars${v.stamp ? `, ${v.stamp.toLowerCase()}` : ''}` : `An empty poster. ${v.hint ?? ''}`);
/** A poster `w` rem wide. */
export function Poster({ of, w, bare }: { of: PosterView | OwnPoster; w: number; bare?: boolean }) {
  const { scale, dpr } = viewport.get();
  const o = { w: w * 16, scale: scale * Math.min(dpr, 2), ...(bare ? { bare } : {}) };
  const id = 'own' in of ? `own/${of.reward}/${of.name}/${of.title}/${JSON.stringify(of.appearance)}` : `${of.id}/${of.profile ? 1 : 0}/${of.bounty}/${of.stamp}`;
  return <Painted id={`${id}/${bare ? 1 : 0}@${w}x${o.scale}`} paint={() => poster(of, o)} style={`width:${w}rem;height:${(w * SHAPE).toFixed(3)}rem`} />;
}
