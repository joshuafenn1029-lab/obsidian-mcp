/** Everything over a duel. At the edges, quiet while you aim, and never in the way of the thumb: only the buttons take touches. */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { pause, pullTrigger, walkAway } from '../../app/flow';
import { go, nav } from '../../app/router';
import { challengeHud } from '../../challenge/hud';
import { hud, type Call, type HudSide } from '../../duel/hud';
import { viewport } from '../../stage/viewport';
import { fight, isRun } from '../fight';
import { useStore } from '../hooks';
import { Plate, Round, sprite, Stars, Surface } from '../kit';
import { ZONE } from '../words';
import { Body } from './Body';
import { ChallengeHud } from './Challenge';
import { learning, Lesson } from './Lesson';
import { shoutPrints } from './shout';
import './hud.css';

/** Loops of a belt. A round that is gone leaves its loop. */
const Belt = ({ left, of }: { left: number; of: number }) => (
  <div class="belt" role="img" aria-label={`${left} of ${of} rounds left`}>
    {Array.from({ length: of }, (_, i) => <i key={i} class={i < left ? '' : 'gone'}><img src={sprite('cartridge')} alt="" /><b /></i>)}
  </div>
);
function Side({ side, who, bullets, stars }: { side: 'player' | 'enemy'; who: HudSide; bullets: number; stars?: number }) {
  // 'Silas “The Rattler” Crowe': what people call him first, what his mother called him below.
  const nick = /“(.+)”/.exec(who.name);
  const sub = side === 'enemy' ? (nick ? who.name.replace(/\s*“.+”\s*/, ' ').trim() : '') : who.sub;
  return (
    <div class={`side ${side}`}>
      <div class="name">{nick ? nick[1] : who.name}</div>
      {sub && <div class="sub">{sub}</div>}
      {stars !== undefined && <Stars n={stars} />}
      <div class="kit"><Body wounds={who.wounds} hand={who.hand} hat={who.hat} flip={side === 'enemy'} /><Belt left={who.bullets} of={Math.min(6, Math.max(bullets, who.bullets))} /></div>
    </div>
  );
}

function Shout() {
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const v = viewport.get(); host.current?.append(...shoutPrints(v.scale * Math.min(v.dpr, 2))); }, []);
  return <div class="shout" ref={host} />;
}
const SUIT: Record<string, string> = { spades: '♠\ufe0e', clubs: '♣\ufe0e', hearts: '♥\ufe0e', diamonds: '♦\ufe0e' };
export function Said({ call }: { call: Call }) {
  if (call.kind === 'draw') return <div class="call draw" role="alert"><Shout /><span class="sr">{call.text}</span>{call.sub && <small>{call.sub}</small>}</div>;
  if (call.kind === 'dirty') return <div class="call dirty show" role="alert">{call.text}</div>;
  if (call.kind === 'foul') return <div class="call foul" role="alert"><div class="fallen show">{call.text}</div>{call.sub && <small>{call.sub}</small>}</div>;
  if (call.kind === 'card') {
    const card = /^The (\w+) of (\w+)\.\s*(.*)$/.exec(call.text);
    if (!card) return <div class="call spoken"><span class="note">{call.text}</span></div>;
    const [, rank = '', suit = '', what] = card;
    const face = { Ace: 'A', King: 'K', Queen: 'Q', Jack: 'J', Two: '2', Ten: '10' }[rank] ?? rank.charAt(0);
    return <div class="call card"><div class={`playing ${/hearts|diamonds/i.test(suit) ? 'warm' : ''}`}><b>{face}</b><i>{SUIT[suit.toLowerCase()]}</i></div><Surface kind="slip" seed={5} class="says on-paper"><strong>{`The ${rank} of ${suit}`}</strong>{what}</Surface></div>;
  }
  return <div class={`call ${call.kind}`}><div class="show">{call.text}<svg viewBox="0 0 120 8" preserveAspectRatio="none" aria-hidden="true"><path d="M2 5Q30 1 60 4T118 3Q90 6 60 6.4T2 5Z" /></svg></div>{call.sub && <small>{call.sub}</small>}</div>;
}
/** A call that is taken back still gets its last few frames. */
function Calls({ call }: { call: Call | null }) {
  const [shown, setShown] = useState<Call | null>(call);
  useEffect(() => {
    if (call) { setShown(call); const t = setTimeout(() => setShown(null), call.kind === 'draw' ? 520 : call.kind === 'card' ? 2600 : 1500); return () => clearTimeout(t); }
    const t = setTimeout(() => setShown(null), 110);
    return () => clearTimeout(t);
  }, [call]);
  return shown && <div key={shown.id} class={`calls ${call ? '' : 'leaving'}`}><Said call={shown} /></div>;
}

export function PauseSheet({ challenge }: { challenge?: boolean }) {
  const e = fight.encounter;
  const cost = challenge ? 'the round does not count.' : e?.mode === 'practice' ? 'nobody will mind.' : isRun(e) ? 'the run ends here. What you have earned is yours.' : 'it counts as a loss, and your streak is gone.';
  return (
    <div class="over" role="dialog" aria-label="Paused">
      <Surface kind="paper" seed={22} class="sheet paused on-paper">
        <h2 class="show">Paused</h2>
        <p class="soft">{challenge ? 'The bottles will wait.' : `${e?.enemy.appearance.body === 'female' ? 'She' : 'He'} is waiting. The exchange starts over when you come back.`}</p>
        <Plate big onClick={() => pause(false)}>Back to it</Plate>
        <div class="walk"><Plate iron onClick={() => go({ at: 'settings' })}>Settings</Plate><Plate iron onClick={walkAway} cue="ui.back">Walk away</Plate></div>
        <p class="fine soft">If you walk away, {cost}</p>
      </Surface>
    </div>
  );
}
export const PauseButton = () => <Round class="pause" label="Pause" cue="ui.open" onClick={() => pause(true)}><svg viewBox="0 0 20 20" width="44%" aria-hidden="true"><path d="M4 2H8V18H4ZM12 2H16V18H12Z" fill="currentColor" /></svg></Round>;

export function Hud() {
  const h = useStore(hud);
  const other = useStore(challengeHud, (s) => s.on);
  const at = useStore(nav, (s) => s.route.at);
  // The scene is built while the introduction is still talking. 'loading' is the workshop entrance, ?duel.
  if (!['duel', 'gallery', 'quickdraw', 'loading'].includes(at)) return null;
  if (other) return <ChallengeHud />;
  if (!h.on) return null;
  const drawing = h.gun === 'drawing' || h.gun === 'aiming';
  return (
    <div class={`hud ${drawing ? 'aiming' : ''} ${h.quiet && !h.paused ? 'quiet' : ''} ${h.handed}`}>
      <Side side="player" who={h.player} bullets={h.bullets} />
      <Side side="enemy" who={h.enemy} bullets={h.bullets} stars={h.enemy.stars} />
      <div class="middle">
        {!h.paused && <PauseButton />}
        {h.exchanges > 1 && h.exchanges < 7 && <div class="pips" role="img" aria-label={`Exchange ${Math.max(1, h.exchange)} of ${h.exchanges}`}>{Array.from({ length: h.exchanges }, (_, i) => <i key={i} class={i + 1 < h.exchange || (i + 1 === h.exchange && (h.phase === 'aftermath' || h.phase === 'over')) ? 'done' : i + 1 === h.exchange ? 'now' : ''} />)}</div>}
      </div>
      <Calls call={h.call} />
      {h.zone && !learning() && <div class="zone" key={h.zone}>{ZONE[h.zone]}</div>}
      <Lesson />
      {h.trigger === 'button' && <button type="button" class={`fire ${h.gun === 'aiming' ? 'ready' : ''}`} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.classList.add('down'); pullTrigger(); }} onPointerUp={(e) => e.currentTarget.classList.remove('down')} onPointerCancel={(e) => e.currentTarget.classList.remove('down')}><span class="show">Fire</span></button>}
      {h.paused && <PauseSheet />}
    </div>
  );
}
