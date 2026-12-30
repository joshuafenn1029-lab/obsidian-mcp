/** The clerk's hand comes up, the stamp comes down, the paper jumps. Once per outlaw, and never again. */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { audio } from '../../audio';
import { viewport } from '../../stage/viewport';
import { systems } from '../../systems';
import type { PosterView } from '../../types/systems';
import { STAMP, stampPicture, type as loadType } from '../art/print';
import { buzz, sprite } from '../kit';
import { known } from '../words';
import { Poster } from './Poster';
import { seedOf, SHAPE, stampSpot, stampTurn } from './poster';
import './ceremony.css';

const W = 14.6;
/** The print itself, on the spot where this poster always gets it. */
function Print({ view }: { view: PosterView }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const seed = seedOf(view.id);
  const [x, y] = stampSpot(seed, W, W * SHAPE);
  const wide = W * 0.86;
  useLayoutEffect(() => {
    void loadType().then(() => {
      const from = stampPicture(view.stamp ?? 'DEFEATED', Math.min(4, (wide * 16 * viewport.get().scale * 2) / STAMP.w), 1 + (seed % 5));
      const to = ref.current;
      if (to) { to.width = from.width; to.height = from.height; to.getContext('2d')?.drawImage(from, 0, 0); }
    });
  }, []);
  return <canvas ref={ref} class="print" style={`left:${x}rem;top:${y}rem;width:${wide}rem;height:${(wide * STAMP.h) / STAMP.w}rem;--turn:${stampTurn(seed)}rad`} />;
}
/** More than this in one sitting is work. The others get theirs the next time the wall is opened, or on their own page. */
const FEW = 5;
const RANK = { boss: 0, legendary: 1, outlaw: 2, drifter: 3 };
export function Ceremony({ due, onDone }: { due: PosterView[]; onDone(last: PosterView): void }) {
  // Whoever matters most first, and properly. The rest go quicker: a clerk has a wall to get through.
  const [list] = useState(() => [...due].sort((a, b) => RANK[a.kind] - RANK[b.kind] || b.stars - a.stars).slice(0, FEW));
  const [i, setI] = useState(0);
  const now = list[i] as PosterView;
  const beat = i === 0 ? 1 : 0.55;
  const next = () => { systems.markStampSeen(now.id); if (i + 1 < list.length) setI(i + 1); else onDone(now); };
  useEffect(() => {
    const lift = setTimeout(() => audio.play('cloth', { volume: 0.5 }), 380 * beat);
    const down = setTimeout(() => { audio.play('stamp'); buzz([18, 30, 50]); }, 1040 * beat);
    const over = setTimeout(next, (i === 0 ? 2500 : 2200) * beat);
    return () => { clearTimeout(lift); clearTimeout(down); clearTimeout(over); };
  }, [i]);
  const seed = seedOf(now.id);
  const [x, y] = stampSpot(seed, W, W * SHAPE);
  // The sprite is 560 x 440 units, its rubber plate 190 x 66 around (115, 73).
  const s = (W * 0.86) / 190;
  return (
    <div class="over ceremony" onClick={next} role="alert" aria-label={`${now.profile ? known(now.profile) : ''}: ${now.stamp?.toLowerCase()}`} style={`--beat:${beat}`}>
      <div class="desk" key={now.id}>
        <div class="victim"><Poster of={now} w={W} bare /><Print view={now} /></div>
        <img class="burst" src={sprite('puff')} alt="" style={`left:${x}rem;top:${y}rem`} />
        <img class="tool" src={sprite('stamp-hand')} alt="" style={`left:${x - 115 * s}rem;top:${y - 73 * s}rem;width:${560 * s}rem;--turn:${stampTurn(seed)}rad`} />
      </div>
      {list.length > 1 && <span class="tally-of fine">{i + 1} of {list.length}</span>}
    </div>
  );
}
