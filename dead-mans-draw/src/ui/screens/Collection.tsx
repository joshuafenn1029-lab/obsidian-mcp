/** The pattern book: everything that exists, and an outline where something is missing. */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { frameFigure } from '../../app/backdrop';
import type { Route } from '../../app/router';
import { lookOf, weaponById } from '../../content/weapons';
import { systems } from '../../systems';
import { SLOT_NAMES, SLOTS, type Slot } from '../../types/appearance';
import type { Rarity } from '../../types/common';
import { Back, Bare, Gun, Item, Mark, RARITY, Surface } from '../kit';
import './shelves.css';

interface Entry { id: string; name: string; blurb: string; rarity: Rarity; owned: boolean; hint: string; picture: preact.ComponentChild }
type Page = Slot | 'guns' | 'finishes';
const titleOf = (p: Page): string => (p === 'guns' ? 'Revolvers' : p === 'finishes' ? 'Gun finishes' : SLOT_NAMES[p]);
const entries = (page: Page): Entry[] => {
  if (page === 'guns') return systems.weapons().map((w) => ({ id: w.def.id, name: w.def.name, blurb: w.def.blurb, rarity: w.def.rarity, owned: w.owned, hint: w.hint, picture: <Gun look={lookOf(w.def)} w={5.6} h={2.56} /> }));
  if (page === 'finishes') return systems.skins().map((s) => ({ id: s.skin.id, name: s.skin.name, blurb: s.skin.blurb, rarity: s.skin.rarity, owned: s.owned, hint: s.hint, picture: <Gun look={lookOf(weaponById('frontier'), s.skin)} w={5.6} h={2.56} /> }));
  return systems.items(page).map((v) => ({ id: v.item.id, name: v.item.name, blurb: v.item.blurb, rarity: v.item.rarity, owned: v.owned, hint: v.hint, picture: <Item id={v.item.id} size={4.3} /> }));
};
export function Collection({ slot }: Extract<Route, { at: 'collection' }>) {
  const [page, setPage] = useState<Page>(slot ?? 'hat');
  const [eye, setEye] = useState<string | null>(null);
  useEffect(() => { frameFigure('away'); return () => frameFigure('menu'); }, []);
  const pages = useMemo(() => ([...SLOTS, 'guns', 'finishes'] as Page[]).map((id) => { const all = id === 'guns' ? systems.weapons() : id === 'finishes' ? systems.skins() : systems.items(id); return { id, have: all.filter((v) => v.owned).length, of: all.length }; }), []);
  const list = useMemo(() => entries(page), [page]);
  const seen = list.find((e) => e.id === eye);
  const sum = (k: 'have' | 'of') => pages.reduce((n, p) => n + p[k], 0);
  return (
    <div class="screen collection">
      <div class="veil" />
      <Surface kind="ledger" spine="right" ruled={30} seed={5} class="index on-paper in-slide">
        <h1 class="show">The pattern book</h1><p class="fine soft num">{sum('have')} of {sum('of')} are yours</p>
        <div class="scroll-y contents">{pages.map((p) => <Bare key={p.id} cue="ui.page" class={p.id === page ? 'on' : ''} pressed={p.id === page} onClick={() => { setPage(p.id); setEye(null); }}><span>{titleOf(p.id)}</span><i /><span class="num">{p.have} of {p.of}</span></Bare>)}</div>
      </Surface>
      <Surface kind="ledger" spine="left" ruled={400} seed={7} class="plates on-paper in-slide" style="--i:1">
        <div class="scroll-y grid" key={page}>{list.map((e) => <Bare key={e.id} class={`entry ${e.owned ? '' : 'missing'} ${eye === e.id ? 'eyed' : ''}`} cue="ui.tap" label={e.owned ? e.name : `${e.name}, missing. ${e.hint}`} onClick={() => setEye(e.id)}>{e.picture}<span class="fine">{e.owned ? e.name : ' '}</span></Bare>)}</div>
        <div class="caption">{seen ? <><Mark rarity={seen.rarity} /><div><b>{seen.name}</b> <span class="fine soft">{RARITY[seen.rarity]}</span><p class="fine">{seen.owned ? seen.blurb : seen.hint}</p></div></> : <p class="fine soft">Tap an outline to hear where it was last seen.</p>}</div>
      </Surface>
      <Back class="on-paper" />
    </div>
  );
}
