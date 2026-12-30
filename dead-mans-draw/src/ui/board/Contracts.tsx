/** Three jobs at a time, written on whatever was at hand. */
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { frameFigure } from '../../app/backdrop';
import { go } from '../../app/router';
import { systems } from '../../systems';
import type { ContractView, Drop } from '../../types/systems';
import { artUrl } from '../art/textures';
import { useStore } from '../hooks';
import { Back, Coins, Item, Mark, Plate, sprite, Surface } from '../kit';
import { Found } from '../screens/Rewards';
import './board.css';

/** Four strokes and one across, the way everybody counts days and dead men. */
const Tallies = ({ n, of }: { n: number; of: number }) => (
  <span class="tallies" role="img" aria-label={`${n} of ${of}`}>
    {of > 15 ? <span class="num">{n} of {of}</span> : Array.from({ length: Math.ceil(of / 5) }, (_, g) => <svg key={g} viewBox="0 0 34 22" aria-hidden="true">{Array.from({ length: Math.min(5, of - g * 5) }, (_, i) => { const got = i < n - g * 5; return <path key={i} d={i < 4 ? `M${5 + i * 7} 2.5L${4 + i * 7} 20` : 'M0 17L33 5'} fill="none" stroke={got ? 'var(--ink)' : '#6f553c55'} stroke-width={got ? 2.6 : 1.6} stroke-linecap="round" />; })}</svg>)}
  </span>
);
export function Job({ job, small, children }: { job: ContractView; small?: boolean; children?: ComponentChildren }) {
  return (
    <Surface kind={small ? 'slip' : 'paper'} seed={1 + (job.id.length % 9)} rough={1.2} class={`job-note on-paper ${small ? 'small' : ''}`}>
      <span class="show">{job.title}</span><span class="text">{job.text}</span><Tallies n={Math.min(job.progress, job.goal)} of={job.goal} />
      {!small && <span class="pay">{job.reward.kind === 'coins' ? <Coins n={job.reward.amount} /> : <>{job.reward.kind === 'item' ? <Item id={job.reward.id} size={3} /> : <Mark rarity={job.rarity} />}{job.rewardName}</>}</span>}
      {children}
      {job.done && <img class="settled" src={sprite('seal-star')} alt="Done" />}
    </Surface>
  );
}
export function Contracts() {
  useStore(systems.profile, (p) => p.contracts);
  const [got, setGot] = useState<Drop | null>(null);
  useEffect(() => { frameFigure('away'); }, []);
  return (
    <div class="screen contracts">
      <div class="off-wall" style={`background-image:url(${artUrl('board.webp')})`} />
      <Back>The wall</Back>
      <div class="jobs">
        {systems.contracts().map((job, i) => (
          <div key={job.id} class="slot in-drop" style={`--i:${i};rotate:${[-1.4, 0.8, 1.7][i % 3]}deg`}>
            <Job job={job}>{job.done && !job.claimed ? <Plate cue="none" onClick={() => setGot(systems.claimContract(job.id))}>Collect</Plate> : job.targetId ? <Plate iron cue="ui.paper" onClick={() => go({ at: 'outlaw', id: job.targetId as string })}>See the poster</Plate> : <span class="fine soft">Paid when it is done.</span>}</Job>
            <img src={artUrl('pin.webp')} alt="" />
          </div>
        ))}
      </div>
      {got && <div class="over"><Found drop={got} why="Paid in full." onDone={() => setGot(null)} /></div>}
    </div>
  );
}
