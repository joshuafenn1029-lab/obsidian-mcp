/** Between the rounds, and after the last one. */
import { useEffect } from 'preact/hooks';
import { frameFigure } from '../../app/backdrop';
import { pickBoon, startGallery, startQuickdraw, startRun } from '../../app/flow';
import { home, type Route } from '../../app/router';
import { audio } from '../../audio';
import { modeById } from '../../content/modes';
import { systems } from '../../systems';
import { NO_WOUNDS } from '../../types/duel';
import { Body } from '../hud/Body';
import { Bare, Coins, Item, number, Plate, sprite, Surface } from '../kit';
import { cap, inWords, plural } from '../words';
import './settings.css';

/** Pictures for the supplies: most of them were painted for this, the rest are clothes that fit the word. */
const THINGS: Record<string, string> = { spectacles: 'eyewear.spectacles-wire', leather: 'vest.leather-black', doctor: 'strap.satchel-worn', boots: 'boots.spurred-brown', watch: 'chest.watch-chain' };
const Thing = ({ icon }: { icon: string }) => (THINGS[icon] ? <Item id={THINGS[icon] as string} size={7.6} /> : <img src={sprite(icon === 'bullets' ? 'cartridge' : icon === 'coins' ? 'purse' : icon)} alt="" />);
export function Boons({ boons, run }: Extract<Route, { at: 'boons' }>) {
  const w = run.wounds;
  useEffect(() => { frameFigure('away'); }, []);
  return (
    <div class="screen supplies">
      <div class="veil" />
      <h1 class="show">Take one. Leave two.</h1>
      <div class="pack"><Body wounds={w ?? NO_WOUNDS} /><span>{cap(inWords(run.wins))} down</span>{run.bulletsLeft !== undefined && <span>{plural(run.bulletsLeft, 'bullet')} left</span>}{w && <span>{w.trauma > 60 ? 'Barely standing' : w.trauma > 25 ? 'Hurting' : 'On your feet'}</span>}</div>
      <Surface kind="wood" seed={18} nails={false} class="counter-top" />
      <div class="offers">{boons.map((b, i) => <Bare key={b.id} class="offer in-drop" style={`--i:${i}`} cue="ui.equip" onClick={() => pickBoon(b.id)}><span class="on-bar"><Thing icon={b.icon} /></span><Surface kind="paper" seed={40 + i} class="label on-paper"><span class="show">{b.name}</span><span>{b.text}</span></Surface></Bare>)}</div>
    </div>
  );
}
const Sums = ({ rows }: { rows: [string, string | number][] }) => <dl class="sums num">{rows.map(([name, v]) => <div key={name}><dt>{name}</dt><i /><dd>{v}</dd></div>)}</dl>;
const out = () => home({ at: 'modes' });
export function RunOver({ run, won, best }: Extract<Route, { at: 'run-over' }>) {
  useEffect(() => { audio.play(won ? 'victory' : 'defeat'); if (best) audio.play('achievement', { delay: 0.9 }); }, []);
  const mode = modeById(run.mode);
  const name = systems.profile.get().name;
  return (
    <div class="screen run-end">
      <div class="veil" />
      <Surface kind="wood" seed={25} nails={false} class="marker in-drop"><p>{won ? 'Still standing' : 'Here fell'}</p><span class="show">{name}</span><span class="show great">{run.wins}</span><p>{won ? `${run.wins === 1 ? 'man' : 'men'} down, and none left` : run.wins ? 'in a row, then one too many' : 'and it was over quickly'}</p></Surface>
      <Surface kind="paper" folded seed={28} class="tab on-paper in-slide">
        <h1 class="show">{mode.name}</h1>
        {best && <p class="note best-yet">Never been done better. Not by you, anyway.</p>}
        <Sums rows={[['Beaten', run.wins], ['Hits', run.shots ? `${run.hits} of ${run.shots}` : 'None'], ...(run.bulletsLeft !== undefined ? [['Bullets left', run.bulletsLeft] as [string, number]] : []), ['Earned', number(run.coins)]]} />
        <div class="row"><Plate iron onClick={out}>Enough</Plate><Plate onClick={() => startRun(run.mode)}>Once more</Plate></div>
      </Surface>
    </div>
  );
}
const MEDALS = ['No medal', 'Copper', 'Silver', 'Gold'];
const Medal = ({ medal, title }: { medal: 0 | 1 | 2 | 3; title: string }) => (
  <Surface kind="wood" seed={25} nails={false} class="marker in-drop"><p>{title}</p>{medal > 0 ? <img class="medal" src={sprite(`medal-${medal}`)} alt="" /> : <span class="show great">0</span>}<span class="show">{MEDALS[medal]}</span></Surface>
);
export function GalleryOver({ score: s, coins, best }: Extract<Route, { at: 'gallery-over' }>) {
  useEffect(() => { audio.play(s.medal ? 'victory' : 'draw-game'); }, []);
  return (
    <div class="screen run-end"><div class="veil" /><Medal medal={s.medal} title="Shooting gallery" />
      <Surface kind="paper" folded seed={28} class="tab on-paper in-slide"><h1 class="show">{number(s.points)} points</h1>{best && <p class="note best-yet">Your best yet. The bottles are nervous.</p>}<Sums rows={[['Hits', `${s.hits} of ${s.shots}`], ['Best run', `${s.bestCombo} in a row`]]} />{coins > 0 && <p><Coins n={coins} sign /></p>}<div class="row"><Plate iron onClick={out}>Enough</Plate><Plate onClick={() => { home({ at: 'modes' }); void startGallery(); }}>Once more</Plate></div></Surface>
    </div>
  );
}
export function QuickdrawOver({ score: s, coins, best }: Extract<Route, { at: 'quickdraw-over' }>) {
  useEffect(() => { audio.play(s.medal ? 'victory' : 'draw-game'); }, []);
  const ms = (t: number | null) => (t === null ? 'None' : `${Math.round(t < 10 ? t * 1000 : t)} ms`);
  return (
    <div class="screen run-end"><div class="veil" /><Medal medal={s.medal} title="Quick-draw drill" />
      <Surface kind="paper" folded seed={28} class="tab on-paper in-slide"><h1 class="show">{s.best === null ? 'Not one' : 'Your hand'}</h1>{best && <p class="note best-yet">Quicker than you have ever been.</p>}<Sums rows={[['Best', ms(s.best)], ['On average', ms(s.average)], ['Too soon', s.fouls]]} /><div class="splits num">{s.times.map((t, i) => <span key={i} class={t === s.best ? 'quickest' : ''}>{ms(t)}</span>)}</div>{coins > 0 && <p><Coins n={coins} sign /></p>}<div class="row"><Plate iron onClick={out}>Enough</Plate><Plate onClick={() => { home({ at: 'modes' }); void startQuickdraw(); }}>Once more</Plate></div></Surface>
    </div>
  );
}
