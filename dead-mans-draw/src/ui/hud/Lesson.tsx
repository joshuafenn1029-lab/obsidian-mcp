/** One instruction at a time, in the moment it is needed. Ordinary duels only get the short one next to the iron. */
import { hud } from '../../duel/hud';
import { useStore } from '../hooks';

export function Lesson() {
  const hint = useStore(hud, (h) => h.hint);
  return hint ? <div class="hint">{hint}</div> : null;
}
