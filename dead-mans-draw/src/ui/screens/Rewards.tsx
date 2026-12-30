/** What was in his pockets, one thing at a time. */
import { useEffect, useState } from 'preact/hooks';
import { afterRewards } from '../../app/flow';
import type { Route } from '../../app/router';
import { audio } from '../../audio';
import { itemById } from '../../content/items';
import { lookOf, skinById, weaponById } from '../../content/weapons';
import { systems } from '../../systems';
import type { Drop } from '../../types/systems';
import { SLOT_NAMES } from '../../types/appearance';
import { Coins, Gun, Item, Mark, Plate, RARITY, sprite, Surface } from '../kit';
import './rewards.css';

/** A drop on its own: picture, name, what it is worth, and what can be done with it at once. */
export function Found({ drop, why, onDone, last = true }: { drop: Drop; why?: string; onDone(): void; last?: boolean }) {
  const { reward: r } = drop;
  useEffect(() => { audio.play(`loot.${drop.rarity}`); }, []);
  const carried = systems.profile.get().weapons.equipped;
  const [picture, blurb, now, use]: [preact.ComponentChild, string, string?, (() => void)?] = r.kind === 'coins' ? [<img class="heap" src={sprite('purse')} alt="" />, 'Counted twice.']
    : r.kind === 'item' ? [<Item id={r.id} size={12.5} label={drop.name} />, itemById(r.id)?.blurb ?? '', 'Wear it now', () => systems.wear(r.id)]
      : r.kind === 'weapon' ? [<Gun look={lookOf(weaponById(r.id))} w={21} h={9.6} label={drop.name} />, weaponById(r.id).blurb, 'Carry it now', () => systems.equipWeapon(r.id)]
        : [<Gun look={lookOf(weaponById(carried), skinById(r.id))} w={21} h={9.6} label={drop.name} />, skinById(r.id)?.blurb ?? '', `Put it on ${weaponById(carried).name.replace('The ', 'the ')}`, () => systems.applySkin(carried, r.id)];
  const kind = r.kind === 'item' ? SLOT_NAMES[itemById(r.id)?.slot ?? 'hat'] : r.kind === 'weapon' ? 'Revolver' : r.kind === 'skin' ? 'Gun finish' : '';
  return (
    <div class={`found f-${drop.rarity}`}>
      <Surface kind={drop.rarity === 'common' || drop.rarity === 'uncommon' ? 'wood' : drop.rarity === 'rare' || drop.rarity === 'epic' ? 'leather' : 'felt'} seed={9} class="tray"><div class="thing">{picture}</div>{!drop.isNew && <i class="twice" />}</Surface>
      <div class="told-of">
        {why && <p class="soft">{why}</p>}
        <h1 class="show">{drop.name}</h1>
        {r.kind !== 'coins' && <p class="worth"><Mark rarity={drop.rarity} />{RARITY[drop.rarity]}{kind && <span class="soft">{kind}</span>}</p>}
        <p>{blurb}</p>
        {!drop.isNew && drop.salvage ? <p class="again">You have one already. The clerk gives you <Coins n={drop.salvage} /></p> : r.kind === 'coins' && <p class="again"><Coins n={r.amount} sign /></p>}
        <div class="row">{drop.isNew && use ? <><Plate iron onClick={onDone}>{last ? 'Put it away' : 'Next'}</Plate><Plate cue={r.kind === 'weapon' ? 'cylinder-close' : 'ui.equip'} onClick={() => { use(); onDone(); }}>{now}</Plate></> : <Plate onClick={onDone}>{last ? 'Move on' : 'Next'}</Plate>}</div>
      </div>
    </div>
  );
}
export function Rewards({ settlement: s }: Extract<Route, { at: 'rewards' }>) {
  const all: { drop: Drop; why: string }[] = [
    ...s.drops.map((drop) => ({ drop, why: s.bossBeaten ? 'Nobody else will ever have one.' : `${s.encounter.enemy.appearance.body === 'female' ? 'She' : 'He'} left something behind.` })),
    ...s.milestones.map(({ view, drop }) => ({ drop, why: `${view.name}. ${view.text}` })),
  ];
  const done = s.contracts.filter((c) => c.done && !c.claimed);
  const [i, setI] = useState(0);
  const next = () => { if (i + 1 < all.length + (done.length ? 1 : 0)) setI(i + 1); else afterRewards(s); };
  const now = all[i];
  return (
    <div class="screen rewards">
      <div class="veil" />
      {now ? <Found key={i} drop={now.drop} why={now.why} onDone={next} last={i + 1 >= all.length + (done.length ? 1 : 0)} /> : done.length > 0 && (
        <Surface kind="paper" seed={12} class="job-done on-paper in-slide"><img src={sprite('seal-star')} alt="" /><h1 class="show">{done.length > 1 ? 'Jobs done' : 'Job done'}</h1>{done.map((c) => <p key={c.id}>{c.title}. {c.text}</p>)}<p class="soft">Collect at the bounty board: {done.map((c) => c.rewardName).join(', ')}.</p><div class="row"><Plate onClick={next}>Move on</Plate></div></Surface>
      )}
      {all.length > 1 && <div class="count fine">{Math.min(i + 1, all.length)} of {all.length}</div>}
    </div>
  );
}
