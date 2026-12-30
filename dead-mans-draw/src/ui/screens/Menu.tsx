/** A crossroads: your gunslinger, a signpost, a purse, and your own face on a nail. */
import { useEffect } from 'preact/hooks';
import { figureGesture, frameFigure } from '../../app/backdrop';
import { go } from '../../app/router';
import { pwa } from '../../pwa';
import { viewport } from '../../stage/viewport';
import { systems } from '../../systems';
import { Poster } from '../board/Poster';
import { useStore } from '../hooks';
import { Bare, Coins, Sign, sprite, tip } from '../kit';
import '../board/board.css';
import './menu.css';

/** The road still open: the last territory whose boss has not been beaten, or the last one there is. */
export const roadAhead = () => { const all = systems.territories(); return all.find((t) => t.open && !t.bossBeaten) ?? all[all.length - 1]; };

export function Menu() {
  const p = useStore(systems.profile);
  useEffect(() => {
    frameFigure('menu');
    // One at a time: tip() refuses while another is up, and never repeats itself.
    if (viewport.get().rotated) tip('tip.turn', 'Turn the phone on its side. The picture is there already.', 'left');
    if (p.stats.duels >= 2) tip('tip.board', 'Everybody you meet ends up on the bounty board. So do you.', 'left');
    if (p.stats.duels >= 5 && !pwa.get().installed) tip('tip.install', 'This plays better from your home screen. Settings, On your phone.', 'left');
  }, []);
  const ahead = roadAhead();
  const rank = systems.rank();
  const fresh = new Set(p.fresh.map((id) => (id.startsWith('skin.') || !id.includes('.') ? 'gun' : 'item')));
  const wall = systems.board().some((v) => v.fresh || v.stampDue) || systems.contracts().some((c) => c.done && !c.claimed);
  const lesson = systems.upgrades().some((u) => u.affordable && !u.locked && u.price !== null);
  return (
    <div class="screen menu">
      <button type="button" class="yourself" aria-label="Your gunslinger" onClick={() => figureGesture((['spin-gun', 'tip-hat', 'crack-neck', 'roll-coin', 'flex-fingers'] as const)[Math.floor(performance.now()) % 5] as 'tip-hat')} />
      <img class="trunk" src={sprite('post')} alt="" />
      <nav class="crossroads" aria-label="Where to">
        <Sign point="right" class="play in-drop" cue="ui.open" onClick={() => go({ at: 'map' })}><span>Ride out{ahead && <small>{ahead.bossReady && !ahead.bossBeaten ? `${ahead.def.name}: the boss is waiting` : ahead.def.name}</small>}</span></Sign>
        <Sign point="left" class="b1 in-drop" fresh={wall} onClick={() => go({ at: 'board' })}>Bounty board</Sign>
        <Sign point="right" class="b2 in-drop" fresh={fresh.has('item')} onClick={() => go({ at: 'outfit' })}>Outfit</Sign>
        <Sign point="left" class="b3 in-drop" fresh={fresh.has('gun')} onClick={() => go({ at: 'weapons' })}>Weapons</Sign>
        <Sign point="right" class="b4 in-drop" fresh={lesson} onClick={() => go({ at: 'upgrades' })}>Training</Sign>
        <Sign point="left" class="b5 in-drop" onClick={() => go({ at: 'modes' })}>Modes</Sign>
        <Sign point="right" class="b6 in-drop" onClick={() => go({ at: 'ledger' })}>Ledger</Sign>
        <Sign point="left" class="b7 in-drop" onClick={() => go({ at: 'settings' })}>Settings</Sign>
        <span class="lamp"><img src={sprite('lantern')} alt="" /></span>
      </nav>
      <div class="purse in-fade"><img src={sprite('purse')} alt="" /><span class="ticket"><Coins n={p.coins} /></span></div>
      <Bare class="yours in-drop" label={`Your own poster: ${rank.title}, ${p.notoriety} dollars. Opens the ledger`} cue="ui.paper" onClick={() => go({ at: 'ledger' })}><Poster of={{ own: true, name: p.name, appearance: p.appearance, reward: p.notoriety, title: rank.title }} w={7.4} /><img class="nail" src={sprite('mark-common')} alt="" /></Bare>
    </div>
  );
}
