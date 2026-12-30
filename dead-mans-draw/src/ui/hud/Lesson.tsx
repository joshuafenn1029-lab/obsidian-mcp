/** One instruction at a time, in the moment it is needed. Ordinary duels only get the short one next to the iron. */
import { hud, type HudState } from '../../duel/hud';
import { ENVIRONMENTS } from '../../content/world';
import { systems } from '../../systems';
import { fight } from '../fight';
import { useStore } from '../hooks';
import { Bare, sprite, Surface } from '../kit';
import { SIGNALS } from '../words';

export const learning = (): boolean => fight.encounter?.mode === 'practice' && !systems.hasSeen('lesson.won') && !systems.hasSeen('lesson.hushed');
/** What to say now, and which way the printer's hand points: at the iron, or up. */
function say(h: HudState): [string, ('at' | 'up')?] | null {
  if (h.phase === 'waiting') return ['He forgot to load. Take your time.'];
  if (h.phase === 'standoff') {
    if (h.gun === 'fumble') return ['Too soon. Wait for the sound, then pull.'];
    if (!h.gripping) return ['Thumb on the iron. Keep it there.', 'at'];
    const signal = SIGNALS[ENVIRONMENTS[fight.encounter?.environment ?? 'town'].signal];
    return [`Good. Now wait for ${signal.charAt(0).toLowerCase()}${signal.slice(1)}.`];
  }
  if (h.phase === 'draw') {
    if (h.gun === 'aiming') return h.zone ? [h.trigger === 'button' ? 'On him. Press Fire.' : 'On him. Let go to fire.'] : ['Steer the circle onto him, then hold still.'];
    if (h.gun === 'fired' || h.gun === 'holstering') return null;
    return h.gripping || h.gun === 'drawing' ? ['Now. Slide your thumb up.', 'up'] : ['Now. Thumb on the iron, slide it up.', 'at'];
  }
  if (h.phase === 'aftermath' && h.enemy.bullets === h.bullets && !Object.values(h.enemy.wounds).some(Boolean)) return ['Missed. He did not notice. Once more.'];
  return null;
}
export function Lesson() {
  const h = useStore(hud);
  if (!learning()) return h.hint ? <div class="hint">{h.hint}</div> : null;
  const now = say(h);
  return (
    <>
      {now && !h.paused && <Surface key={now[0]} kind="slip" seed={4} class="teach on-paper"><span class="note" role="status">{now[0]}</span>{now[1] && <img class={`way ${now[1]}`} src={sprite('hand')} alt="" />}</Surface>}
      {h.phase !== 'over' && !h.paused && <Bare class="hush" cue="ui.back" onClick={() => { systems.see('lesson.hushed'); hud.set({ hint: null }); }}>I know how this works</Bare>}
    </>
  );
}
