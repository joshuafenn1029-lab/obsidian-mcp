/** Handbills on a fence: every other way to get shot at, or not. */
import { useEffect } from 'preact/hooks';
import { frameFigure } from '../../app/backdrop';
import { startGallery, startQuickdraw, startRun } from '../../app/flow';
import { lookOf, weaponById } from '../../content/weapons';
import { systems } from '../../systems';
import type { DuelModeId, ModeId } from '../../types/modes';
import { Back, Bare, Gun, Item, sprite, Surface, toast } from '../kit';
import './shelves.css';

/** Ink of each bill, and what is printed in the middle of it. */
const BILL: Record<Exclude<ModeId, 'frontier'>, { ink: string; picture: () => preact.ComponentChild }> = {
  endless: { ink: '#7b2f28', picture: () => <><Item id="hat.cattleman-black" size={3.4} /><Item id="hat.gambler-wine" size={4} /><Item id="hat.bowler-brown" size={3.4} /></> },
  survival: { ink: '#33493c', picture: () => <><img src={sprite('bandage')} alt="" /><img src={sprite('bottle')} alt="" /></> },
  distance: { ink: '#2a3550', picture: () => <img class="tall" src={sprite('milestone')} alt="" /> },
  closerange: { ink: '#4f2c40', picture: () => <><Gun look={lookOf(weaponById('frontier'))} w={5} h={2.3} /><Gun look={lookOf(weaponById('mule-kick'))} w={5} h={2.3} class="facing" /></> },
  bossrush: { ink: '#1a1216', picture: () => <img class="tall" src={sprite('seal-skull')} alt="" /> },
  accuracy: { ink: '#7a5410', picture: () => <img class="tall" src={sprite('target')} alt="" /> },
  quickdraw: { ink: '#3d6763', picture: () => <Item id="chest.watch-chain" size={6} /> },
  practice: { ink: '#6b4427', picture: () => <Item id="hat.straw-worn" size={6} /> },
};
const RUNS: ModeId[] = ['endless', 'survival', 'distance', 'closerange', 'bossrush'];
export function Modes() {
  useEffect(() => { frameFigure('away'); return () => frameFigure('menu'); }, []);
  const start = (id: ModeId) => {
    const shut = (e: unknown) => { console.error(e); toast('The range is shut today.', 'lock'); };
    if (id === 'accuracy') startGallery().catch(shut); else if (id === 'quickdraw') startQuickdraw().catch(shut); else startRun(id as DuelModeId);
  };
  return (
    <div class="screen modes">
      <div class="off-wall" />
      <div class="fence scroll-x">
        {systems.modes().filter((m) => m.def.id !== 'frontier').sort((a, b) => Number(b.open) - Number(a.open)).map((m, i) => {
          const bill = BILL[m.def.id as Exclude<ModeId, 'frontier'>];
          return (
            <Bare key={m.def.id} class={`handbill in-drop ${m.open ? '' : 'shut'}`} style={`--i:${i};--bill:${bill.ink};rotate:${[-1.2, 0.9, -0.4, 1.4][i % 4]}deg`} cue={m.open ? 'ui.paper' : 'ui.deny'} label={`${m.def.name}. ${m.def.pitch}${m.open ? '' : ` ${m.def.lock}`}`} onClick={() => (m.open ? start(m.def.id) : toast(m.def.lock ?? 'Not yet.', 'lock'))}>
              <Surface kind={i % 3 === 1 ? 'old' : 'paper'} seed={20 + i} rough={1.3} class="cover" />
              <span class="show">{m.def.name}</span>
              <span class="cut">{bill.picture()}</span>
              <span class="pitch">{m.def.pitch}</span>
              {m.open ? <span class="note best">{m.best ?? 'Nobody has tried.'}</span> : <span class="strip"><img src={sprite('lock')} alt="" />{m.def.lock}</span>}
              {m.open && RUNS.includes(m.def.id) && <span class="fine small-print">Close the game and the run is over.</span>}
            </Bare>
          );
        })}
      </div>
      <Back />
    </div>
  );
}
