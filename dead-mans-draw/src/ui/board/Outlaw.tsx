/** Off the wall and into your hand: the poster, and everything that ever happened between you. */
import { useEffect } from 'preact/hooks';
import { frameFigure } from '../../app/backdrop';
import { challengeTerritory } from '../../app/flow';
import { go, type Route } from '../../app/router';
import { weaponById } from '../../content/weapons';
import { bossById, territoryById } from '../../content/world';
import { systems } from '../../systems';
import type { Zone } from '../../types/duel';
import type { OutlawRecord } from '../../types/profile';
import { artUrl } from '../art/textures';
import { useStore } from '../hooks';
import { Back, Coins, Plate, Stars, Surface } from '../kit';
import { born, cap, known, pro, times } from '../words';
import { Ceremony } from './Ceremony';
import { HABITS } from './habits';
import { Poster } from './Poster';
import './board.css';

const most = <K extends string>(o: Partial<Record<K, number>>): K | null => (Object.entries(o) as [K, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
const SPOT: Partial<Record<Zone, string>> = { head: 'the head', chest: 'the chest', stomach: 'the stomach', gunArm: 'the gun arm', offArm: 'the off arm', leg: 'the leg', hat: 'the hat', gun: 'the gun' };
/** The record the way you would write it down yourself. */
function notes(r: OutlawRecord, he: string): string[] {
  const n = r.wins + r.losses + r.draws;
  if (!n) return [`Seen, not fought. ${cap(he)} looked back.`];
  const { miss: _missed, ...zones } = r.zones;
  const zone = most(zones);
  const gun = most(r.weapons);
  return [
    `Met ${times(n)}. ${r.wins ? `Won ${times(r.wins)}` : 'Never won'}${r.losses ? `, lost ${times(r.losses)}` : ''}${r.draws ? `, drew ${times(r.draws)}` : ''}.`,
    r.wins ? `${[r.killed && `Buried ${times(r.killed)}`, r.spared && `${r.killed ? 'let' : 'Let'} go ${times(r.spared)}`].filter(Boolean).join(', ')}.` : '',
    r.shots ? `Hit ${r.hits} of ${r.shots}${zone ? `, mostly ${SPOT[zone]}` : ''}.` : '',
    r.bestShot !== null ? `My best: ${r.bestShot.toFixed(2)} seconds.` : '',
    gun ? `With ${weaponById(gun).name.replace('The ', 'the ')}${Object.keys(r.weapons).length > 1 ? ', mostly' : ''}.` : '',
  ].filter(Boolean);
}
export function Outlaw({ id }: Extract<Route, { at: 'outlaw' }>) {
  useStore(systems.profile);
  useEffect(() => { frameFigure('away'); systems.markPosterSeen(id); }, []);
  const v = systems.poster(id);
  if (!v) return <div class="screen"><div class="veil" /><Back /></div>;
  const e = v.profile;
  const land = systems.territories().find((t) => t.def.id === v.territory);
  const boss = e?.bossId ? bossById(e.bossId) : null;
  const ready = Boolean(land?.open && (v.kind !== 'boss' || land.bossReady || land.bossBeaten));
  const place = territoryById(v.territory).name;
  return (
    <div class="screen outlaw">
      <div class="off-wall" style={`background-image:url(${artUrl('board.webp')})`} />
      <div class="in-hand"><Poster of={v} w={15.4} bare={v.stampDue} /></div>
      {e ? (
        <Surface kind="paper" folded seed={26} class="dossier on-paper in-slide">
          <div><h1 class="show">{known(e)}</h1><p class="aka">{boss ? boss.epithet : e.nickname ? `Christened ${born(e)}` : 'No other name'}<Stars n={v.stars} color="#a8772a" /></p></div>
          <div class="halves scroll-y">
            <div><p class="note crime">{e.crime}.</p><p class="story">{e.bio}</p><div class="note record">{v.record && notes(v.record, pro(e).he).map((t) => <p key={t}>{t}</p>)}</div></div>
            <dl>
              <div><dt>Carries</dt><dd>{weaponById(e.weaponId).name}</dd></div>
              <div><dt>{boss ? 'Known for' : HABITS[e.archetype].name}</dt><dd>{boss ? boss.hook : HABITS[e.archetype].habit}</dd></div>
              {!boss && <div><dt>What to do</dt><dd>{HABITS[e.archetype].advice}</dd></div>}
              <div><dt>Found in</dt><dd>{place}</dd></div>
              <div><dt>Has paid you</dt><dd><Coins n={v.record?.paid ?? 0} /></dd></div>
            </dl>
          </div>
          <div class="row"><span class="fine soft">{v.record?.wins ? 'Beaten before, so the poster pays a third.' : 'The first win pays the poster in full.'}</span><Plate disabled={!ready} onClick={() => challengeTerritory(v.territory, v.kind === 'boss' ? { boss: true } : { enemyId: v.id })}>{ready ? `Hunt ${pro(e).him}` : land?.open ? 'Will not see you yet' : 'The road is closed'}</Plate></div>
        </Surface>
      ) : (
        <Surface kind="paper" folded seed={27} class="dossier on-paper in-slide">
          <div><h1 class="show">Nobody you know</h1><p class="aka">The printer left the name open.</p></div>
          <p class="note riddle">{v.hint}</p>
          <div class="row"><span class="fine soft">{v.kind === 'legendary' ? 'Stories cannot be hunted. They turn up.' : place}</span>{v.kind !== 'legendary' && <Plate disabled={!land?.open} onClick={() => go({ at: 'territory', id: v.territory })}>{land?.open ? `Look in ${place.replace('The ', 'the ')}` : 'The road is closed'}</Plate>}</div>
        </Surface>
      )}
      <Back />
      {v.stampDue && <Ceremony due={[v]} onDone={() => {}} />}
    </div>
  );
}
