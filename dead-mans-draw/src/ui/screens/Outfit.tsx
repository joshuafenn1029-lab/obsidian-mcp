/** A wardrobe beside the street: a rail of what you wear, a drawer of what you could, three pegs, and a mirror. */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { figureGesture, frameFigure, type Framing } from '../../app/backdrop';
import { go, type Route } from '../../app/router';
import { ITEMS } from '../../content/items';
import { systems } from '../../systems';
import { REQUIRED_SLOTS, SLOT_NAMES, SLOTS, type Slot } from '../../types/appearance';
import type { ItemView } from '../../types/systems';
import { useStore } from '../hooks';
import { Back, Bare, Coins, Item, Mark, number, Plate, RARITY, sprite, Surface, Tag, toast } from '../kit';
import { Looks } from './Arrival';
import './shelves.css';

const FRAME: Partial<Record<Slot, Framing>> = { hat: 'closeup', trinket: 'closeup', hair: 'closeup', facialHair: 'closeup', eyewear: 'closeup', mouth: 'closeup', bandana: 'closeup', neck: 'closeup', boots: 'boots', pants: 'boots' };
const never = (slot: Slot): boolean => REQUIRED_SLOTS.includes(slot) || slot === 'hair';
let lastSlot: Slot = 'hat';

export function Outfit({ slot: first }: Extract<Route, { at: 'outfit' }>) {
  const p = useStore(systems.profile);
  const [slot, setSlot] = useState<Slot>(first ?? lastSlot);
  const [mirror, setMirror] = useState(false);
  const [peg, setPeg] = useState<number | null>(null);
  const [eye, setEye] = useState<string | null>(null);
  lastSlot = slot;
  useEffect(() => { frameFigure(mirror ? 'closeup' : (FRAME[slot] ?? 'menu')); }, [slot, mirror]);
  useEffect(() => () => frameFigure('menu'), []);
  const inside = systems.items(slot).filter((v) => v.fits && (v.owned || v.item.source === 'shop'));
  const worn = inside.find((v) => v.worn);
  const seen = inside.find((v) => v.item.id === eye) ?? worn;
  // Looked at is no longer new.
  useEffect(() => { const t = setTimeout(() => { for (const v of systems.items(slot)) if (v.fresh) systems.markFresh(v.item.id, false); }, 1200); return () => clearTimeout(t); }, [slot]);
  const news = useMemo(() => new Set(systems.items().filter((v) => v.fresh).map((v) => v.item.slot)), [p.fresh]);
  const tap = (v: ItemView) => { setEye(v.item.id); if (v.owned && !v.worn) { systems.wear(v.item.id); if (slot === 'hat') figureGesture('tip-hat'); } };
  const buy = (v: ItemView) => { if (systems.buyItem(v.item.id)) { systems.wear(v.item.id); toast(`${v.item.name}. Yours.`, 'coin'); } };
  const price = seen && !seen.owned ? (seen.item.price ?? 0) : null;
  return (
    <div class="screen outfit">
      <Surface kind="wood" seed={3} class="cabinet in-slide">
        {mirror ? (
          <Surface kind="paper" seed={9} class="mirror-note on-paper"><Looks><Plate class="sign-in" onClick={() => setMirror(false)}>That is me</Plate></Looks></Surface>
        ) : (
          <>
            <div class="rail scroll-x" role="tablist" aria-label="What to change">
              {SLOTS.filter((s) => s !== 'facialHair' || p.appearance.body === 'male').map((s) => <button key={s} type="button" role="tab" data-press data-cue="ui.tab" aria-selected={s === slot} aria-label={SLOT_NAMES[s]} class={`hook ${s === slot ? 'on' : ''}`} onClick={() => { setSlot(s); setEye(null); }}>{p.appearance.items[s] ? <Item id={p.appearance.items[s] as string} size={2.5} /> : <span class="empty"><Item id={ITEMS.find((i) => i.slot === s)?.id as string} size={2.5} /></span>}{news.has(s) && <img class="new" src={sprite('mark-epic')} alt="Something new" />}</button>)}
            </div>
            <div class="drawer-head"><h1 class="show">{SLOT_NAMES[slot]}</h1><Tag cue="ui.page" onClick={() => go({ at: 'collection', slot })}>Collection</Tag><span class="ticket"><Coins n={p.coins} /></span></div>
            <div class="drawer scroll-y" key={slot}>
              {!never(slot) && <Bare class={`cubby ${worn ? '' : 'on'}`} cue="cloth" label="Nothing" onClick={() => { systems.takeOff(slot); setEye(null); }}><span class="none">Nothing</span></Bare>}
              {inside.map((v) => <Bare key={v.item.id} class={`cubby ${v.worn ? 'on' : ''} ${v.owned ? '' : 'for-sale'} ${eye === v.item.id ? 'eyed' : ''}`} cue={v.owned ? 'ui.equip' : 'ui.tap'} pressed={v.worn} label={`${v.item.name}, ${RARITY[v.item.rarity]}${v.owned ? '' : `, ${v.item.price} coins`}`} onClick={() => tap(v)}><Item id={v.item.id} size={4.1} /><Mark rarity={v.item.rarity} />{!v.owned && <span class="price num">{number(v.item.price ?? 0)}</span>}{v.fresh && <img class="new" src={sprite('mark-epic')} alt="New" />}</Bare>)}
            </div>
            <Surface kind="slip" seed={5} class="about on-paper">
              {seen ? <><div><b>{seen.item.name}</b> <span class="fine soft">{RARITY[seen.item.rarity]}</span><p class="fine">{seen.item.blurb}</p></div>{price !== null ? <Plate cue="buy" disabled={p.coins < price} onClick={() => buy(seen)}>{p.coins < price ? `${number(price - p.coins)} short` : `Buy for ${number(price)}`}</Plate> : null}</> : <p class="fine">Nothing worn here. The street has seen worse.</p>}
            </Surface>
          </>
        )}
      </Surface>
      <div class="pegs">
        <Bare class="glass" cue="ui.open" label="Change your face, build and hair" onClick={() => setMirror(!mirror)}><img src={sprite('mirror')} alt="" /><span>Face</span></Bare>
        {[0, 1, 2].map((i) => <Bare key={i} class={`peg ${p.outfits[i] ? 'full' : ''}`} cue="ui.open" label={`Peg ${i + 1}${p.outfits[i] ? '' : ', empty'}`} onClick={() => setPeg(i)}><img src={sprite('peg')} alt="" /><span>{p.outfits[i]?.hat ? <Item id={p.outfits[i]?.hat as string} size={1.9} /> : p.outfits[i] ? 'Full' : 'Empty'}</span></Bare>)}
      </div>
      <Back />
      {peg !== null && (
        <div class="over" onClick={() => setPeg(null)}><Surface kind="paper" seed={13} class="sheet on-paper"><h2 class="show">Peg {['one', 'two', 'three'][peg]}</h2><p>{p.outfits[peg] ? 'Something of yours is hanging here.' : 'Empty. Hang up what you are wearing, and come back for it.'}</p><div class="row"><Plate iron cue="ui.pin" onClick={() => { systems.saveOutfit(peg); toast('Hung up.', 'peg'); }}>Hang this up</Plate>{p.outfits[peg] && <Plate cue="ui.equip" onClick={() => systems.wearOutfit(peg)}>Put it on</Plate>}</div></Surface></div>
      )}
    </div>
  );
}
