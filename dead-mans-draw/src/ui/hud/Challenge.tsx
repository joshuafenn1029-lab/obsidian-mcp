/** The shooting gallery and the drill: what is left in the cylinder, what is left on the clock. */
import { challengeHud } from '../../challenge/hud';
import { useStore } from '../hooks';
import { number } from '../kit';
import { PauseButton, PauseSheet, Said } from './Hud';

/** Seen from behind, the way you load it. */
export function Cylinder({ rounds, of, turning }: { rounds: number; of: number; turning: boolean }) {
  return (
    <svg class={`cylinder ${turning ? 'turning' : ''}`} viewBox="-50 -50 100 100" role="img" aria-label={`${rounds} of ${of} rounds left`}>
      <circle r="46" fill="#55504e" stroke="var(--ink)" stroke-width="5" /><circle r="38" fill="none" stroke="#8c8784" stroke-width="1.6" />
      {Array.from({ length: of }, (_, i) => { const a = (i / of) * Math.PI * 2 - Math.PI / 2; return <g key={i} transform={`translate(${Math.cos(a) * 27} ${Math.sin(a) * 27})`}><circle r="10.6" fill="var(--ink)" />{i < rounds && <><circle r="9" fill="var(--brass)" /><circle r="9" fill="none" stroke="#6f4f22" stroke-width="1.6" /><circle r="3" fill="#8c8784" stroke="var(--ink)" stroke-width="1.2" /></>}</g>; })}
      <circle r="6" fill="#2a2426" stroke="var(--ink)" stroke-width="3" />
    </svg>
  );
}
export function ChallengeHud() {
  const h = useStore(challengeHud);
  const late = h.seconds !== null && h.seconds <= 10;
  return (
    <div class="hud challenge">
      <div class="side player"><div class="name">{h.title}</div>{h.mode === 'accuracy' && <Cylinder rounds={h.rounds} of={h.cylinder} turning={h.reloading} />}{h.reloading && <div class="sub">Reloading</div>}</div>
      <div class="middle">{!h.paused && <PauseButton />}</div>
      {h.mode === 'accuracy' ? (
        <div class="side enemy score"><div class="points num">{number(h.points)}</div>{h.seconds !== null && <div class={`clock num ${late ? 'late' : ''}`}>{h.seconds} s</div>}{h.combo > 1 && <div class="combo show" key={h.combo}>{h.combo} in a row</div>}</div>
      ) : (
        <ol class="side enemy times num">{Array.from({ length: 7 }, (_, i) => { const t = h.times[i]; return <li key={i} class={t === undefined ? 'todo' : t === null ? 'early' : ''}>{t === undefined ? 'to come' : t === null ? 'too soon' : `${Math.round(t)} ms`}</li>; })}</ol>
      )}
      {h.call && <div key={h.call.id} class="calls"><Said call={h.call} /></div>}
      {h.hint && <div class="hint">{h.hint}</div>}
      {h.paused && <PauseSheet challenge />}
    </div>
  );
}
