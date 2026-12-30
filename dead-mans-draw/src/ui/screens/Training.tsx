/** Behind the livery stable: nine targets, and a hole in one for every lesson paid for. */
import { useEffect, useState } from 'preact/hooks';
import { frameFigure } from '../../app/backdrop';
import { audio } from '../../audio';
import { systems } from '../../systems';
import { useStore } from '../hooks';
import { Back, buzz, Coins, number, Plate, sprite, Surface } from '../kit';
import './shelves.css';

/** Where the bullets went, worst first. */
const HOLES: [number, number][] = [[30, 68], [66, 26], [60, 64], [38, 38], [51, 49]];
export function Training() {
  const p = useStore(systems.profile);
  const all = systems.upgrades();
  const [eye, setEye] = useState(() => all.find((u) => u.affordable && !u.locked)?.id ?? all[0]?.id);
  const [shot, setShot] = useState<string | null>(null);
  useEffect(() => { frameFigure('away'); return () => frameFigure('menu'); }, []);
  const u = all.find((x) => x.id === eye) ?? all[0];
  if (!u) return null;
  const train = () => { if (systems.buyUpgrade(u.id)) { setShot(`${u.id}/${u.level + 1}`); audio.play('shot.standard', { volume: 0.7 }); audio.play('upgrade', { delay: 0.16 }); buzz(35); } };
  return (
    <div class="screen training">
      <div class="veil" />
      <div class="beam"><Surface kind="wood" seed={15} class="cover" nails={false} /></div>
      <div class="range" role="listbox" aria-label="Lessons">{all.map((x, i) => (
        <button key={x.id} type="button" role="option" aria-selected={x.id === u.id} aria-label={`${x.name}, level ${x.level} of ${x.max}${x.locked ? `, ${x.locked}` : ''}`} data-press data-cue="ui.tab" class={`lane ${x.id === u.id ? 'on' : ''} ${x.locked ? 'shut' : ''}`} style={`--late:${-i * 0.7}s`} onClick={() => setEye(x.id)}>
          <span class="swinging"><i class="ch" /><i class="ch" /><span class={`target ${shot?.startsWith(`${x.id}/`) ? 'struck' : ''}`} key={shot?.startsWith(`${x.id}/`) ? shot : 'still'}><img src={sprite('target')} alt="" />{HOLES.slice(0, x.level).map(([l, t], k) => <img key={k} class="hole" src={sprite('hole')} alt="" style={`left:${l}%;top:${t}%`} />)}{x.locked && <img class="padlock" src={sprite('lock')} alt="" />}</span></span>
          <span class="lesson-name">{x.name}</span>
        </button>
      ))}</div>
      <Surface kind="paper" seed={16} class="lesson on-paper in-slide" key={u.id}>
        <div><h1 class="show">{u.name}</h1><p class="soft">{u.blurb}</p></div>
        <dl><div><dt>Now, {u.level} of {u.max}</dt><dd>{u.now}</dd></div><div><dt>{u.next ? 'After the next lesson' : 'Nothing left to teach'}</dt><dd>{u.next ?? 'You could teach it yourself.'}</dd></div></dl>
        <div class="fee"><Coins n={p.coins} />{u.locked ? <span class="strip"><img src={sprite('lock')} alt="" />{u.locked}</span> : u.price === null ? <span class="strip">Learned</span> : <Plate cue="none" disabled={!u.affordable} onClick={train}>{u.affordable ? `Train for ${number(u.price)}` : `${number(u.price - p.coins)} short of ${number(u.price)}`}</Plate>}</div>
      </Surface>
      <Back />
    </div>
  );
}
