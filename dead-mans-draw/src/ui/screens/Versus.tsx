/** Two names and a street. Anybody gets a page out of a dime novel; a boss gets the whole cover, a legend is unrolled. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { faceOff } from '../../app/flow';
import type { Route } from '../../app/router';
import { audio } from '../../audio';
import { weaponById } from '../../content/weapons';
import { bossById } from '../../content/world';
import { systems } from '../../systems';
import type { BossId } from '../../types/common';
import { Poster } from '../board/Poster';
import { fight } from '../fight';
import { Portrait, Stars, Surface } from '../kit';
import { born, cap, inWords, known, pro, times, where } from '../words';
import './versus.css';

/** Ground and rays behind each boss, and what the lights do while he comes in. */
const ENTRANCE: Record<BossId, [ground: string, ray: string, how: string]> = {
  'black-jackal': ['#241a1c', '#4a3428', 'dust'], 'ma-calloway': ['#5a2c2c', '#7a4234', 'plain'], 'silver-bullet': ['#6d7f86', '#a9b9ba', 'glint'],
  'red-jack': ['#3d1a24', '#63262d', 'plain'], 'iron-sheriff': ['#3c4247', '#5a6266', 'dust'], widow: ['#1c1622', '#352a40', 'lamps'],
  hangman: ['#2a3338', '#46545a', 'plain'], undertaker: ['#1f1b27', '#3b3549', 'lamps'], 'last-reckoning': ['#5b554a', '#8d8572', 'glint'],
};
export function Versus({ encounter: e, isNew, legendary }: Extract<Route, { at: 'versus' }>) {
  const { enemy } = e;
  const boss = enemy.bossId ? bossById(enemy.bossId) : null;
  const legend = !boss && (legendary || enemy.kind === 'legendary');
  const [leaving, setLeaving] = useState(false);
  const gone = useRef(false);
  const walk = () => { if (gone.current) return; gone.current = true; setLeaving(true); void faceOff(); };
  useEffect(() => {
    fight.encounter = e;
    audio.play(boss ? 'boss-intro' : legend ? 'legend-appears' : 'ui.page');
    const t = setTimeout(walk, boss || legend ? 5600 : isNew ? 4200 : 3000);
    return () => clearTimeout(t);
  }, []);
  const p = systems.profile.get();
  const place = `${where(e.environment, e.time)}. ${cap(inWords(e.distance))} paces.`;
  const met = p.registry[enemy.id];
  const before = met && met.wins + met.losses > 0 ? `${met.wins ? `You have beaten ${pro(enemy).him} ${times(met.wins)}` : `You have never beaten ${pro(enemy).him}`}${met.losses ? `. ${cap(pro(enemy).he)} has beaten you ${times(met.losses)}` : ''}.` : null;
  const words = <Surface kind="slip" seed={7} class={`words on-paper ${enemy.lines.intro.length > 90 ? 'long' : ''}`}><span class="note">“{enemy.lines.intro}”</span></Surface>;
  const foot = <div class="foot">{leaving ? 'Walking out' : 'Tap to walk out'}</div>;
  if (boss) {
    const [ground, ray, how] = ENTRANCE[boss.id];
    return (
      <div class={`screen versus boss ${how} ${leaving ? 'leaving' : ''}`} style={`--ground:${ground};--ray:${ray}`} onClick={walk} role="button" tabIndex={0}>
        <div class="rays" />
        <Portrait who={enemy.appearance} w={27} h={27} flip style="silhouette" class="shade" /><Portrait who={enemy.appearance} w={27} h={27} flip face="narrow" class="figure" />
        <div class="bill"><div class="show giant">{boss.name}</div><div class="epithet">{boss.epithet}</div><Stars n={enemy.stars} />{words}</div>
        <div class="place">{place}</div>{foot}
      </div>
    );
  }
  const view = legend ? systems.poster(enemy.id) : null;
  if (view) {
    return (
      <div class={`screen versus legend ${leaving ? 'leaving' : ''}`} onClick={walk} role="button" tabIndex={0}>
        <div class="rays" />
        <div class="unroll"><Poster of={view} w={15.6} /><i class="roll" /></div>
        <div class="bill"><div class="lead">Nobody made this one up.</div><div class="show giant">{known(enemy)}</div>{enemy.nickname && <div class="epithet">{born(enemy)}</div>}<Stars n={enemy.stars} />{words}</div>
        <div class="place">{place}</div>{foot}
      </div>
    );
  }
  return (
    <div class={`screen versus pair r-${enemy.rarity} ${leaving ? 'leaving' : ''}`} onClick={walk} role="button" tabIndex={0}>
      <div class="half mine"><div class="rays" /><Portrait who={p.appearance} w={21} h={21} face="narrow" class="figure" /></div>
      <div class="half his"><div class="rays" /><Portrait who={enemy.appearance} w={21} h={21} flip face="narrow" class="figure" /></div>
      <div class="gutter" />
      <div class="who mine"><div class="show">{p.name}</div><div>{weaponById(p.weapons.equipped).name}</div></div>
      <div class="who his"><div class="show">{known(enemy)}</div>{enemy.nickname && <div>{born(enemy)}</div>}<Stars n={enemy.stars} />{before && <div class="fine">{before}</div>}</div>
      {words}
      <div class="place">{e.label ? `${e.label}. ` : ''}{place}</div>{foot}
    </div>
  );
}
