/** The gunsmith's counter. One revolver on the baize, the rest in the case, and every number next to the one you carry. */
import { useEffect, useState } from 'preact/hooks';
import { figureGesture, frameFigure } from '../../app/backdrop';
import type { Route } from '../../app/router';
import { lookOf } from '../../content/weapons';
import { systems } from '../../systems';
import type { WeaponStats } from '../../types/weapons';
import { useStore } from '../hooks';
import { Back, Bare, Coins, Gauge, Gun, Mark, number, Plate, RARITY, sprite, Surface, toast } from '../kit';
import './shelves.css';

const NAMES: [keyof WeaponStats, string][] = [['draw', 'Draw'], ['accuracy', 'Accuracy'], ['steadiness', 'Steadiness'], ['handling', 'Handling'], ['range', 'Range'], ['power', 'Power'], ['control', 'Kick held'], ['reload', 'Reload']];
export function Weapons({ id }: Extract<Route, { at: 'weapons' }>) {
  const p = useStore(systems.profile);
  const [eye, setEye] = useState(id ?? p.weapons.equipped);
  useEffect(() => { frameFigure('menu'); }, []);
  const all = systems.weapons();
  const mine = all.find((w) => w.equipped);
  const gun = all.find((w) => w.def.id === eye) ?? mine;
  useEffect(() => { if (gun?.fresh) systems.markFresh(gun.def.id, false); }, [eye]);
  if (!gun || !mine) return null;
  const { def } = gun;
  const price = def.price ?? 0;
  const carry = () => { systems.equipWeapon(def.id); figureGesture('spin-gun'); };
  const buy = () => { if (systems.buyWeapon(def.id)) { systems.equipWeapon(def.id); toast(`${def.name}. Sign here.`, 'coin'); } };
  const order = [...all].sort((a, b) => Number(b.owned) - Number(a.owned));
  return (
    <div class="screen weapons">
      <Surface kind="felt" seed={6} class="counter in-slide">
        <div class="gun-head"><h1 class="show">{def.name}</h1><span class="worth fine"><Mark rarity={def.rarity} />{RARITY[def.rarity]}</span><span class="ticket"><Coins n={p.coins} /></span></div>
        <div class={`lying ${gun.owned ? '' : 'not-yours'}`} key={def.id}><Gun look={lookOf(def, gun.skin ?? undefined)} w={15} h={6.86} label={def.name} /></div>
        <div class="notches">{NAMES.map(([k, name]) => <div key={k}><span class="fine">{name}</span><Gauge label={name} value={gun.effective[k]} than={mine.effective[k]} /></div>)}</div>
        <div class="trait"><p class="fine">{def.blurb}</p>{def.passive.id !== 'none' && <p class="fine"><b>{def.passive.name}.</b> {def.passive.text}</p>}</div>
        <div class="deal">
          {gun.owned && <div class="finishes scroll-x" role="group" aria-label="Finish"><Bare class={`chip ${gun.skin ? '' : 'on'}`} label="Plain, as it came" cue="ui.equip" onClick={() => systems.applySkin(def.id, null)}><i style={`--metal:${def.look.metal};--grip:${def.look.grip};--accent:${def.look.accent}`} /></Bare>{systems.skins().filter((s) => s.owned).map(({ skin, fresh }) => { const l = lookOf(def, skin); return <Bare key={skin.id} class={`chip ${gun.skin?.id === skin.id ? 'on' : ''}`} label={skin.name} cue="ui.equip" onClick={() => { systems.applySkin(def.id, skin.id); if (fresh) systems.markFresh(skin.id, false); toast(skin.name); }}><i style={`--metal:${l.metal};--grip:${l.grip};--accent:${l.accent}`} /></Bare>; })}</div>}
          {gun.equipped ? <span class="strip">On your hip</span> : gun.owned ? <Plate cue="cylinder-close" onClick={carry}>Carry it</Plate> : def.source === 'shop' ? <Plate cue="buy" disabled={p.coins < price} onClick={buy}>{p.coins < price ? `${number(price - p.coins)} short` : `Buy for ${number(price)}`}</Plate> : <span class="strip"><img src={sprite('lock')} alt="" />{gun.hint}</span>}
        </div>
        <div class="case scroll-x" role="listbox" aria-label="Revolvers">{order.map((w) => <button key={w.def.id} type="button" role="option" data-press data-cue="ui.tab" aria-selected={w.def.id === def.id} aria-label={`${w.def.name}${w.owned ? '' : ', not yours'}`} class={`slot-gun ${w.def.id === def.id ? 'on' : ''} ${w.owned ? '' : 'missing'}`} onClick={() => setEye(w.def.id)}><Gun look={lookOf(w.def, w.skin ?? undefined)} w={5.7} h={2.6} />{w.equipped && <i class="hip" />}{w.fresh && <img class="new" src={sprite('mark-epic')} alt="New" />}</button>)}</div>
      </Surface>
      <Back />
    </div>
  );
}
