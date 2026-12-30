/** Combat HUD. Placeholder until the UI engineer replaces it. Must never cover the duelists or catch touches meant for the iron. */
import { hud } from '../../duel/hud';
import type { Wounds } from '../../types/duel';
import { useStore } from '../hooks';

const hurt = (w: Wounds): string => [w.stomach && 'stomach', w.armN && 'gun arm', w.armF && 'off arm', (w.legN || w.legF) && 'leg'].filter(Boolean).join(', ');
export function Hud() {
  const h = useStore(hud);
  if (!h.on) return null;
  const box = 'position:absolute;top:calc(var(--safe-top) + .6rem);color:#f4ead2;font:600 .8rem/1.3 Georgia,serif;text-shadow:0 1px 3px #000';
  return (
    <div style="position:absolute;inset:0;pointer-events:none">
      <div style={`${box};left:calc(var(--safe-left) + 1rem)`}>{h.player.name}<br />{'●'.repeat(h.player.bullets)}{'○'.repeat(Math.max(0, h.bullets - h.player.bullets))}<br />{hurt(h.player.wounds)}</div>
      <div style={`${box};right:calc(var(--safe-right) + 1rem);text-align:right`}>{h.enemy.name}<br />{'●'.repeat(h.enemy.bullets)}{'○'.repeat(Math.max(0, h.bullets - h.enemy.bullets))}<br />{hurt(h.enemy.wounds)}</div>
      <div style={`${box};left:50%;transform:translateX(-50%)`}>{h.exchange} / {h.exchanges}</div>
      {h.zone && <div style="position:absolute;left:50%;bottom:1rem;transform:translateX(-50%);color:#f4ead2;font:600 .8rem Georgia,serif;text-shadow:0 1px 3px #000">{h.zone}</div>}
      {h.call && <div key={h.call.id} style={`position:absolute;left:0;right:0;top:26%;text-align:center;font:900 ${h.call.kind === 'draw' || h.call.kind === 'dirty' ? 4.6 : 2.2}rem/1 Georgia,serif;color:${h.call.kind === 'draw' || h.call.kind === 'dirty' || h.call.kind === 'foul' ? '#c81e17' : '#f4ead2'};text-shadow:0 3px 0 #1a1216,0 0 18px #0008`}>{h.call.text}{h.call.sub && <div style="font-size:.95rem;color:#f4ead2;margin-top:.4rem">{h.call.sub}</div>}</div>}
      {h.hint && <div style="position:absolute;right:calc(var(--safe-right) + 7.5rem);bottom:calc(var(--safe-bottom) + 2.6rem);color:#f4ead2;font:600 .95rem Georgia,serif;text-shadow:0 1px 3px #000">{h.hint}</div>}
    </div>
  );
}
