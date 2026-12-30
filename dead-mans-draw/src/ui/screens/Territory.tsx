/** One place: what is told about it, who is wanted in it, and who owns it. */
import { useEffect } from 'preact/hooks';
import { frameFigure } from '../../app/backdrop';
import { challengeTerritory } from '../../app/flow';
import { go, type Route } from '../../app/router';
import { bossById } from '../../content/world';
import { systems } from '../../systems';
import { Poster, posterLabel } from '../board/Poster';
import { useStore } from '../hooks';
import { Back, Bare, Plate, sprite, Surface } from '../kit';
import { inWords, plural, pro } from '../words';
import './map.css';

export function Territory({ id }: Extract<Route, { at: 'territory' }>) {
  useStore(systems.profile);
  useEffect(() => { frameFigure('away'); }, []);
  const t = systems.territories().find((v) => v.def.id === id);
  if (!t) return null;
  const boss = bossById(t.def.boss);
  const lord = systems.poster(`boss-${t.def.boss}`);
  const locals = systems.board({ territory: id }).filter((v) => v.kind === 'outlaw').slice(0, t.posters);
  const left = Math.max(0, t.def.toBoss - t.wins);
  return (
    <div class="screen territory">
      <div class="veil" />
      <Surface kind="ledger" spine="right" ruled={24} seed={4} class="ledger-page left on-paper in-slide">
        <h1 class="show">{t.def.name}</h1>
        <p class="tagline">{t.def.tagline}</p>
        <p class="story">{t.def.story}</p>
        <div class="tally">{t.bossBeaten ? <span>{boss.name} is beaten. The rest are still wanted.</span> : <><div role="img" aria-label={`${Math.min(t.wins, t.def.toBoss)} of ${t.def.toBoss} wins`}>{Array.from({ length: t.def.toBoss }, (_, i) => <i key={i} class={i < t.wins ? 'hit' : ''} />)}</div><span>{left ? `${plural(left, 'more win')} and ${boss.name.replace('The ', 'the ')} will see you` : `${boss.name} is waiting`}</span></>}</div>
        <div class="go"><Plate big cue="horse" onClick={() => challengeTerritory(id)}>Ride in</Plate></div>
      </Surface>
      <Surface kind="ledger" spine="left" ruled={24} seed={6} class="ledger-page right on-paper in-slide" style="--i:1">
        <div class="lord">
          {lord && <Bare cue="ui.paper" label={posterLabel(lord)} onClick={() => go({ at: 'outlaw', id: lord.id })}><Poster of={lord} w={9.4} bare={lord.stampDue} /></Bare>}
          <div class="words-of"><span class="show">{boss.name}</span><span class="soft">{boss.epithet}</span><span>{t.bossBeaten ? 'Beaten, and still sore about it.' : boss.hook}</span>{t.bossReady || t.bossBeaten ? <Plate iron={t.bossBeaten} onClick={() => challengeTerritory(id, { boss: true })}>{t.bossBeaten ? 'Fight again' : `Call ${lord?.profile ? pro(lord.profile).him : 'the boss'} out`}</Plate> : <span class="strip"><img src={sprite('lock')} alt="" />{`Will not see you before ${inWords(t.def.toBoss)} wins`}</span>}</div>
        </div>
        <p class="found-here">Wanted here: {t.postersFound} of {t.posters} met, {t.postersBeaten} beaten</p>
        <div class="locals">{locals.map((v) => <Bare key={v.id} cue="ui.paper" label={posterLabel(v)} onClick={() => go({ at: 'outlaw', id: v.id })}><Poster of={v} w={2.95} bare={v.stampDue} /></Bare>)}</div>
      </Surface>
      <Back class="on-paper">Map</Back>
    </div>
  );
}
