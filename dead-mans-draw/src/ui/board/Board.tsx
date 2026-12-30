/** The bounty wall. It opens on your own face; the frontier hangs to the right, paid work and campfire stories to the left. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { frameFigure } from '../../app/backdrop';
import { go, type Route } from '../../app/router';
import { audio } from '../../audio';
import { territoryById, TERRITORIES } from '../../content/world';
import { viewport } from '../../stage/viewport';
import { systems } from '../../systems';
import { RARITIES } from '../../types/common';
import type { BountyStatus } from '../../types/enemies';
import type { BoardFilter, ContractView } from '../../types/systems';
import { artUrl } from '../art/textures';
import { useStore } from '../hooks';
import { Back, Bare, number, Plate, RARITY, sprite, Stars, Surface, Tag } from '../kit';
import { Ceremony } from './Ceremony';
import { Job } from './Contracts';
import { hang, type Pin } from './layout';
import { Poster, posterLabel } from './Poster';
import { SHAPE } from './poster';
import './board.css';

const STATUS: Record<BountyStatus, string> = { unknown: 'Never met', active: 'At large', defeated: 'Beaten', legendary: 'Legends beaten', completed: 'Bosses beaten' };
const said = (f: BoardFilter): string | null => {
  const parts = [f.territory && territoryById(f.territory).name, f.stars && `${f.stars} ${f.stars === 1 ? 'star' : 'stars'}`, f.rarity && (f.rarity === 'boss' ? 'Bosses' : RARITY[f.rarity]), f.status && STATUS[f.status]].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
};
/** Coming back from a poster, the wall hangs where you left it. */
const memory: { at: number | null; filter: BoardFilter } = { at: null, filter: {} };

function Filters({ value, set, close }: { value: BoardFilter; set(f: BoardFilter): void; close(): void }) {
  const pick = <K extends keyof BoardFilter>(key: K, v: BoardFilter[K]) => { const next = { ...value }; if (next[key] === v) delete next[key]; else next[key] = v; set(next); };
  return (
    <div class="over filters" onClick={close}>
      <Surface kind="wood" seed={11} class="clip" role="dialog" label="Who to show">
        <div onClick={(e) => e.stopPropagation()}>
          <div class="group" role="group" aria-label="Territory">{TERRITORIES.map((t) => <Tag key={t.id} on={value.territory === t.id} onClick={() => pick('territory', t.id)}>{t.name}</Tag>)}</div>
          <div class="group" role="group" aria-label="Difficulty">{[1, 2, 3, 4, 5].map((n) => <Tag key={n} on={value.stars === n} label={`${n} stars`} onClick={() => pick('stars', n)}><Stars n={n} of={n} color="#8a5a1c" /></Tag>)}</div>
          <div class="group" role="group" aria-label="Rarity">{RARITIES.map((r) => <Tag key={r} on={value.rarity === r} onClick={() => pick('rarity', r)}>{r === 'boss' ? 'Bosses' : RARITY[r]}</Tag>)}</div>
          <div class="group" role="group" aria-label="Status">{(Object.keys(STATUS) as BountyStatus[]).map((s) => <Tag key={s} on={value.status === s} onClick={() => pick('status', s)}>{STATUS[s]}</Tag>)}</div>
          <div class="row"><Plate iron disabled={!said(value)} onClick={() => set({})}>Show everybody</Plate><Plate onClick={close}>Look at the wall</Plate></div>
        </div>
      </Surface>
    </div>
  );
}
function Tally() {
  const t = systems.registryTotals();
  return <Surface kind="slip" seed={19} class="tally-slip on-paper"><p class="note">Met {t.met}.</p><p class="note">Beaten {t.beaten}.</p><p class="note">Bosses: {t.bosses} of {t.bossesOf}.</p>{t.legendsOf > 0 && <p class="note">Legends: {t.legends} of {t.legendsOf}.</p>}<p class="note">Paid ${number(t.bountyValue)}.</p></Surface>;
}

export function Board({ filter }: Extract<Route, { at: 'board' }>) {
  const p = useStore(systems.profile);
  const v = useStore(viewport);
  const [want, setWant] = useState<BoardFilter>(() => filter ?? memory.filter);
  const [open, setOpen] = useState(false);
  const [stamped, setStamped] = useState(false);
  const wall = useRef<HTMLDivElement>(null);
  const rem = 16 * v.scale;
  const h = Math.round((v.h / rem) * 100) / 100;
  const screenW = v.w / rem;
  const title = said(want);
  const jobs = systems.contracts();
  const views = useMemo(() => systems.board(want), [p.registry, p.bosses, p.territories, want]);
  const plan = useMemo(() => hang(views, h, title, jobs.length), [views, h, title, jobs.length]);
  const due = useMemo(() => systems.board().filter((x) => x.stampDue), [p.registry]);
  /** Which half screen of the wall we are at. Only what hangs near it exists. */
  const step = screenW / 2;
  const [half, setHalf] = useState(() => (title === null ? Math.floor(((memory.at ?? plan.home) - step) / step) : 0));

  useEffect(() => { frameFigure('away'); audio.music('board'); return () => { audio.music('menu'); }; }, []);
  const show = (x: number, smooth = false) => wall.current?.scrollTo({ left: (x - screenW / 2) * rem, ...(smooth ? { behavior: 'smooth' as const } : {}) });
  useLayoutEffect(() => show(title === null ? (memory.at ?? plan.home) : 0), [title, h, rem]);
  useEffect(() => {
    const el = wall.current;
    if (!el) return;
    let last = el.scrollLeft;
    let wind = 0;
    let frame = 0;
    const tick = () => {
      const now = el.scrollLeft;
      // Paper drags behind a wall that is pushed past, and settles when it stops.
      wind += (((now - last) / rem) * 2.2 - wind) * 0.25;
      last = now;
      el.style.setProperty('--wind', `${Math.max(-7, Math.min(7, wind)).toFixed(2)}deg`);
      if (title === null) memory.at = now / rem + screenW / 2;
      setHalf(Math.floor(now / rem / step));
      frame = Math.abs(wind) > 0.03 ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };
    el.addEventListener('scroll', wake, { passive: true });
    wake();
    return () => { el.removeEventListener('scroll', wake); cancelAnimationFrame(frame); };
  }, [title, h, rem]);
  const change = (f: BoardFilter) => { memory.filter = f; setWant(f); };

  const [from, to] = [(half - 1) * step, (half + 4) * step];
  const box = (q: Pin) => `left:${q.x.toFixed(2)}rem;top:${q.y.toFixed(2)}rem;width:${q.w.toFixed(2)}rem;--tilt:${q.tilt.toFixed(2)}deg;--sway:${(5 + (Math.abs(q.tilt * 7) % 4)).toFixed(1)}s;--late:${(-(q.x * 1.7) % 9).toFixed(1)}s`;
  const sheet = (q: Pin) => `${box(q)};height:${(q.w * SHAPE).toFixed(2)}rem`;
  const wide = (q: Pin) => Math.round(q.w * 100) / 100;
  const rank = systems.rank();
  return (
    <div class="screen board">
      <div class="wall scroll-x" ref={wall} tabIndex={0} aria-label="The bounty wall">
        <div class="planks" style={`width:${Math.max(plan.width, screenW)}rem;background-image:url(${artUrl('board.webp')});background-position-x:${plan.shift.toFixed(2)}rem`}>
          {plan.pins.filter((q) => q.x + q.w > from && q.x < to).map((q) => q.is === 'poster' ? (
            <Bare key={q.view.id} class={`pinned ${q.view.kind} ${q.view.profile ? '' : 'blank'}`} style={sheet(q)} label={posterLabel(q.view)} cue="ui.paper" onClick={() => go({ at: 'outlaw', id: q.view.id })}>
              <span class="leaf"><Poster of={q.view} w={wide(q)} bare={q.view.stampDue} /></span><img class="nail" src={artUrl(q.view.rarity === 'common' || q.view.rarity === 'uncommon' ? 'nail.webp' : 'pin.webp')} alt="" />{q.view.fresh && <img class="new" src={sprite('mark-epic')} alt="New" />}
            </Bare>
          ) : q.is === 'sign' ? (
            <div key={q.id} class="town-sign" style={box(q)}><i /><i /><span class="sign"><span>{q.text}<small>{q.sub}</small></span></span></div>
          ) : q.is === 'own' ? (
            <Bare key="own" class="pinned own" style={sheet(q)} label={`Your own poster. ${rank.title}, ${p.notoriety} dollars`} cue="ui.paper" onClick={() => go({ at: 'ledger' })}><span class="leaf"><Poster of={{ own: true, name: p.name, appearance: p.appearance, reward: p.notoriety, title: rank.title }} w={wide(q)} /></span><img class="nail" src={artUrl('nail.webp')} alt="" /></Bare>
          ) : q.is === 'job' ? (
            <Bare key={`job${q.index}`} class="pinned job" style={box(q)} label={`Job: ${jobs[q.index]?.title}`} cue="ui.paper" onClick={() => go({ at: 'contracts' })}><span class="leaf"><Job job={jobs[q.index] as ContractView} small /></span><img class="nail" src={artUrl('pin.webp')} alt="" /></Bare>
          ) : <div key="tally" class="pinned" style={box(q)}><span class="leaf"><Tally /></span><img class="nail" src={artUrl('pin.webp')} alt="" /></div>)}
          {plan.lamps.filter((l) => l > from && l < to).map((l) => <span key={l.toFixed(0)} class="lamp" style={`left:${(l - 1.55).toFixed(2)}rem`}><img src={sprite('lantern')} alt="" /></span>)}
          {title !== null && views.length === 0 && <Surface kind="paper" seed={2} class="nobody on-paper"><p class="show">Nobody like that</p><p>Not on this wall. Ask for less, or go and make somebody famous.</p><Plate onClick={() => change({})}>Show everybody</Plate></Surface>}
        </div>
      </div>
      <div class="air" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={`left:${(i * 37) % 100}%;top:${(i * 53) % 90}%;--d:${11 + (i % 5) * 3}s;--l:${-i * 2.3}s;--s:${0.5 + (i % 4) * 0.22}`} />)}</div>
      <div class="gloom" />
      <Back />
      <div class="hung"><Tag on={title !== null} cue="ui.open" onClick={() => setOpen(true)}>{title ?? 'Everybody'}</Tag>{title !== null && <Plate iron onClick={() => change({})}>Show all</Plate>}</div>
      {open && <Filters value={want} set={change} close={() => setOpen(false)} />}
      {!open && !stamped && due.length > 0 && <Ceremony due={due} onDone={(last) => { setStamped(true); const q = plan.pins.find((x) => x.is === 'poster' && x.view.id === last.id); if (q) show(q.x + q.w / 2, true); }} />}
    </div>
  );
}
