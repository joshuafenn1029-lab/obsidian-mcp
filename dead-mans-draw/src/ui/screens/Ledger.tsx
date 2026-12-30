/** Your own book: what you have done, what you are known for, what is still to do. */
import { useEffect, useState } from 'preact/hooks';
import { frameFigure } from '../../app/backdrop';
import type { Route } from '../../app/router';
import { systems } from '../../systems';
import { Back, Coins, number, sprite, Surface, Tag } from '../kit';
import './settings.css';

const pct = (a: number, b: number): string => (b ? `${Math.round((a / b) * 100)} %` : 'None yet');
const span = (s: number): string => (s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);
type Tab = 'record' | 'achievements' | 'milestones';
export function Ledger({ tab: first }: Extract<Route, { at: 'ledger' }>) {
  const [tab, setTab] = useState<Tab>(first ?? 'record');
  useEffect(() => { frameFigure('away'); return () => frameFigure('menu'); }, []);
  const p = systems.profile.get();
  const s = systems.stats();
  const rank = systems.rank();
  const deeds = systems.achievements();
  const far = systems.milestones();
  const sums: [string, string | number][] = [
    ['Duels', s.duels], ['Won', s.wins], ['Lost', s.losses], ['Drawn', s.draws], ['Winning streak', s.streak], ['Longest streak', s.bestStreak], ['Hits', pct(s.hits, s.shots)], ['Headshots', s.headshots], ['Quickest hand', s.fastestReaction === null ? 'None yet' : `${s.fastestReaction.toFixed(2)} s`], ['Quickest shot', s.fastestShot === null ? 'None yet' : `${s.fastestShot.toFixed(2)} s`],
    ['Untouched', s.untouched], ['Too soon', s.fouls], ['Hats shot off', s.hatsShot], ['Guns shot away', s.disarms], ['Buried', s.killed], ['Let go', s.spared], ['Dead man’s draws', s.deadMansDraws], ['Longest shot', s.longestWin ? `${s.longestWin} paces` : 'None yet'], ['Bosses beaten', s.bossesBeaten], ['Legends beaten', s.legendsBeaten], ['Jobs done', s.contractsDone], ['Coins earned', number(s.coinsEarned)], ['Coins spent', number(s.coinsSpent)], ['Time in the saddle', span(s.playSeconds)],
  ];
  return (
    <div class="screen ledger-book">
      <div class="veil" />
      <Surface kind="ledger" spine="right" ruled={26} seed={12} class="book-l on-paper in-slide">
        <div><h1 class="show">{p.name}</h1><p class="standing">{rank.title}</p></div>
        <div><p class="soft">Reward on your head</p><p class="reward num">${number(p.notoriety)}</p>{rank.to !== null && <><div class="to-next" role="img" aria-label="Progress to the next name"><i style={`width:${Math.min(100, ((p.notoriety - rank.from) / (rank.to - rank.from)) * 100)}%`} /></div><p class="fine soft">${number(rank.to - p.notoriety)} more and they will call you something worse.</p></>}</div>
        <p class="note">{deeds.filter((d) => d.done).length} of {deeds.length} deeds, {far.filter((m) => m.done).length} of {far.length} milestones.</p>
      </Surface>
      <Surface kind="ledger" spine="left" ruled={27.5} seed={14} class="book-r on-paper in-slide" style="--i:1">
        <div class="scroll-y" key={tab}>
          {tab === 'record' && <dl class="sums num">{sums.map(([name, v]) => <div key={name}><dt>{name}</dt><i /><dd>{v}</dd></div>)}</dl>}
          {tab === 'achievements' && <ul class="deeds">{[...deeds].sort((a, b) => Number(b.done) - Number(a.done)).map((d) => <li key={d.id} class={d.done ? '' : 'todo'}>{d.done ? <img src={sprite('seal-star')} alt="Done" /> : <span class="round-n num">{d.goal > 1 ? `${number(Math.min(d.progress, d.goal))}/${number(d.goal)}` : ''}</span>}<div><b>{d.name}</b><span class="fine soft">{d.text}</span></div></li>)}</ul>}
          {tab === 'milestones' && <ul class="deeds">{far.map((m) => <li key={m.id} class={m.done ? '' : 'todo'}>{m.done ? <img src={sprite('seal-tick')} alt="Done" /> : <span class="round-n num">{m.progress}/{m.goal}</span>}<div><b>{m.name}</b><span class="fine soft">{m.text}</span><span class="fine prize">{m.reward.kind === 'coins' ? <Coins n={m.reward.amount} /> : m.rewardName}</span></div></li>)}</ul>}
        </div>
      </Surface>
      <div class="leaves"><Tag on={tab === 'record'} cue="ui.page" onClick={() => setTab('record')}>Record</Tag><Tag on={tab === 'achievements'} cue="ui.page" onClick={() => setTab('achievements')}>Deeds</Tag><Tag on={tab === 'milestones'} cue="ui.page" onClick={() => setTab('milestones')}>Milestones</Tag></div>
      <Back class="on-paper" />
    </div>
  );
}
