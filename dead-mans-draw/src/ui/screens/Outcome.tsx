/** The front page. Who is left, how good it was, and what it paid, counted out coin by coin. */
import { useEffect } from 'preact/hooks';
import { afterOutcome, rematch } from '../../app/flow';
import type { Route } from '../../app/router';
import { audio } from '../../audio';
import { bossById, ENVIRONMENTS, territoryById } from '../../content/world';
import { gradeReaction } from '../../duel/hud';
import type { Settlement } from '../../types/systems';
import type { Zone } from '../../types/duel';
import { Body } from '../hud/Body';
import { useSteps } from '../hooks';
import { Coins, number, Plate, Portrait, sprite, Surface } from '../kit';
import { cap, inWords, known, pro, seconds, ZONE } from '../words';
import './outcome.css';

const WHERE: Partial<Record<Zone, string>> = { head: 'in the head', chest: 'in the chest', stomach: 'in the stomach', gunArm: 'in the arm', offArm: 'in the arm', leg: 'in the leg' };
function story(s: Settlement): { mood: string; head: string; text: string } {
  const { result: r, encounter: e } = s;
  const him = known(e.enemy);
  const at = `${ENVIRONMENTS[e.environment].name}, ${inWords(e.distance)} paces`;
  const last = r.exchanges[r.exchanges.length - 1];
  if (r.how === 'dead-mans-draw') return { mood: 'both', head: 'Dead man’s draw', text: `Both of you went down in the same breath. The bell tolled once. A while later you got up, and so did ${pro(e.enemy).he}. Nobody was paid.` };
  if (r.outcome === 'draw') return { mood: 'draw', head: 'Nobody wins', text: `${at}. ${cap(inWords(r.exchanges.length))} exchanges, and you are both still standing. The crowd wants its money back.` };
  if (r.outcome === 'loss') return { mood: 'loss', head: r.how === 'quit' ? 'You walked away' : r.how === 'yielded' ? 'You gave up' : `${him} is still walking`, text: r.how === 'quit' ? 'People saw.' : `“${e.enemy.lines.win}” ${last?.enemyZone && WHERE[last.enemyZone] ? `${cap(pro(e.enemy).he)} got you ${WHERE[last.enemyZone]}. ` : ''}You will be sore for a while, and quicker next time.` };
  const shot = r.zones.filter((z) => WHERE[z]);
  const hit = shot[shot.length - 1];
  if (r.how === 'yielded' || r.how === 'outlasted') return { mood: 'win alive', head: `${him} gives up`, text: `${at}. ${hit ? `Shot ${WHERE[hit]}, hands in the air. ` : ''}“${e.enemy.lines.lose}” Alive pays a quarter more.` };
  return { mood: 'win', head: `${him} is dead`, text: `${at}. ${hit ? `Shot ${WHERE[hit]}, ${r.shots === 1 ? 'one bullet' : `${inWords(r.shots)} bullets`}. ` : ''}“${e.enemy.lines.lose}”` };
}
export function Outcome({ settlement: s }: Extract<Route, { at: 'outcome' }>) {
  const { result: r, encounter: e } = s;
  const { mood, head, text } = story(s);
  const boss = s.bossBeaten && s.poster?.firstWin ? bossById(s.bossBeaten) : null;
  const [told, finish] = useSteps(s.coins.length + 1, 230, (i) => { if (s.total > 0) audio.play(i < s.coins.length ? 'coin' : 'coins'); });
  useEffect(() => { audio.play(boss ? 'boss-down' : r.outcome === 'win' ? 'victory' : r.outcome === 'loss' ? 'defeat' : r.how === 'dead-mans-draw' ? 'signal.toll' : 'draw-game'); }, []);
  const title = boss ? `${boss.name} is ${r.how === 'killed' || r.how === 'bled-out' ? 'dead' : 'finished'}` : head;
  const more = s.drops.length + s.milestones.length > 0 || s.contracts.some((c) => c.done);
  const run = e.mode !== 'frontier' && e.mode !== 'practice';
  const next = more ? (s.drops.length ? `See what ${pro(e.enemy).he} left` : 'See what you earned') : !run ? 'Move on' : s.step.kind === 'next' ? 'Next one' : s.step.kind === 'choose' ? 'Search the place' : 'That is that';
  const facts: [string, string, string?][] = [
    ['First to move', seconds(r.bestReaction), r.bestReaction === null ? undefined : gradeReaction(r.bestReaction)],
    ['Signal to shot', seconds(r.bestShotTime), r.bestShotTime !== null && r.bestShotTime < 1 ? 'Under a second' : undefined],
    ['Hits', `${r.hits} of ${r.shots}`, r.zones.filter((z) => z !== 'miss').map((z) => ZONE[z]).join(', ') || undefined],
  ];
  return (
    <div class={`screen outcome ${mood}`} onClick={finish}>
      {boss && <div class="fallen-boss"><Portrait who={e.enemy.appearance} w={17} h={19} face="dead" style="print" label={boss.name} /></div>}
      <Surface kind={mood === 'loss' || mood === 'both' ? 'old' : 'paper'} folded seed={31} class={`page-one on-paper in-slide ${boss ? 'wide' : ''}`}>
        <h1 class="show" style={`font-size:${Math.max(1.6, Math.min(2.35, 46 / title.length)).toFixed(2)}rem`}>{title}</h1>
        <p class="tale">{text}</p>
        <div class="facts">
          <Body wounds={r.enemyWounds} flip hat={!r.hatShot} />
          {facts.map(([what, value, aside]) => <div key={what}><span class="soft fine">{what}</span><b class="num">{value}</b><span class="fine">{aside ?? '\u00a0'}</span></div>)}
        </div>
        {s.total > 0 ? (
          <div class="bill-of">
            <ul>{s.coins.map((c, i) => <li key={c.label} class={i < told ? 'told' : ''}><span>{c.label}</span><i /><span class="num">{number(c.amount)}</span></li>)}</ul>
            <div class={`total ${told > s.coins.length ? 'told' : ''}`}><Coins n={s.total} /></div>
          </div>
        ) : <p class="nothing soft">{mood === 'loss' ? 'It costs you nothing but the winning streak.' : e.mode === 'practice' ? 'Practice pays in practice.' : 'No coins change hands.'}</p>}
        {s.territoryOpened && <p class="opened"><img src={sprite('seal-tick')} alt="" />The road to {territoryById(s.territoryOpened).name} is open.</p>}
        {!s.territoryOpened && s.bossReady && <p class="opened"><img src={sprite('seal-skull')} alt="" />{bossById(territoryById(s.bossReady).boss).name} will see you now.</p>}
        <div class="row">{!run && !boss && <Plate iron onClick={(ev) => { ev.stopPropagation(); rematch(); }}>{r.outcome === 'win' ? 'Again' : 'Again, faster'}</Plate>}<Plate onClick={(ev) => { ev.stopPropagation(); afterOutcome(s); }}>{next}</Plate></div>
      </Surface>
    </div>
  );
}
