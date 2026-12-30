/** House rules, nailed up behind the bar. */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { frameFigure } from '../../app/backdrop';
import { isFighting } from '../../app/flow';
import { home } from '../../app/router';
import { pwa, promptInstall } from '../../pwa';
import { systems } from '../../systems';
import type { Settings as Rules } from '../../types/profile';
import { useStore } from '../hooks';
import { ask, Back, Bare, Plate, Surface, Tag, toast } from '../kit';
import { Slide } from '../kit/Slide';
import './settings.css';

type Page = 'sound' | 'hands' | 'sight' | 'save' | 'phone';
const PAGES: [Page, string][] = [['sound', 'Sound'], ['hands', 'Hands'], ['sight', 'Blood and thunder'], ['save', 'Your save'], ['phone', 'On your phone']];
const Row = ({ name, aside, children }: { name: string; aside?: string; children: ComponentChildren }) => <div class="rule-row"><div><b>{name}</b>{aside && <p class="fine soft">{aside}</p>}</div><div class="answers">{children}</div></div>;
/** Lets the page show what is going on before the phone is busy for a second. */
const shown = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));

function Save() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const out = async () => {
    setWrong(null); setBusy('Writing it all down'); await shown();
    const text = systems.exportCode();
    setCode(text); setBusy(null);
    try { await navigator.clipboard.writeText(text); toast('Copied. Paste it somewhere safe.', 'seal-tick'); } catch { area.current?.select(); toast('Written below. Hold it to copy.'); }
  };
  const into = async () => {
    const text = code.trim();
    if (!text) { setWrong('Paste a save code into the box first.'); return; }
    if (!await ask({ title: 'Replace this game?', text: 'The code takes over. What is on this phone now is gone unless you copied it first.', yes: 'Replace it', no: 'Leave it', grave: true })) return;
    setBusy('Reading it back'); await shown();
    const r = systems.importCode(text);
    setBusy(null);
    if (r.ok) { setCode(''); toast('There you are again.', 'seal-tick'); home(); } else setWrong(r.why);
  };
  const reset = async () => {
    if (!await ask({ title: 'Burn everything?', text: `${systems.profile.get().name}, every poster, every coin and every hat. There is no copy unless you made one.`, yes: 'Burn it', no: 'Keep it', grave: true })) return;
    if (!await ask({ title: 'Last chance', text: 'This cannot be undone. Not by us, not by anybody.', yes: 'Strike the match', no: 'Put it out', grave: true })) return;
    systems.reset(); location.reload();
  };
  return (
    <>
      <p>Your save is one long code. Copy it to move to another phone, or to be safe.</p>
      <textarea ref={area} class="code" value={code} rows={3} placeholder="Paste a save code here" spellcheck={false} autocapitalize="off" autocomplete="off" aria-label="Save code" onInput={(e) => { setCode(e.currentTarget.value); setWrong(null); }} />
      {wrong && <p class="wrong" role="alert">{wrong}</p>}
      <div class="row">{busy ? <span class="strip">{busy}</span> : <><Plate onClick={() => void out()}>Copy my save</Plate><Plate iron onClick={() => void into()}>Load this code</Plate></>}<Plate iron class="burn" cue="ui.deny" onClick={() => void reset()}>Start over</Plate></div>
    </>
  );
}
function Phone() {
  const s = useStore(pwa);
  return (
    <>
      <p>{s.installed ? 'It lives on your home screen. That is the best seat in the house.' : 'Put the game on your home screen: it fills the glass, and plays without a signal.'}</p>
      {!s.installed && (s.canPrompt ? <div class="row"><Plate onClick={() => void promptInstall()}>Put it on the home screen</Plate></div> : (
        <div class="ways">
          <div class={s.ios ? 'you' : ''}><b>iPhone and iPad</b><ol><li>Open this page in Safari.</li><li>Tap Share <svg class="share" viewBox="0 0 20 24" aria-hidden="true"><path d="M10 15V2M5.6 6 10 1.8 14.4 6M6 9.4H3V22H17V9.4H14" fill="none" stroke="currentColor" stroke-width="1.8" /></svg>, then Add to Home Screen.</li><li>Open it from there.</li></ol></div>
          <div class={s.ios ? '' : 'you'}><b>Android</b><ol><li>Open the menu of your browser.</li><li>Tap Install app, or Add to Home screen.</li><li>Open it from there.</li></ol></div>
        </div>
      ))}
      {!s.installed && s.ios && <p class="soft">What you did in Safari does not follow by itself. Copy your save first, and load it in the new one.</p>}
      {s.offline !== 'unsupported' && <p class="soft">{s.offline === 'ready' ? 'Everything is on the phone. No signal needed.' : `Packing for the road: ${Math.round(s.progress * 100)} %.`}</p>}
      {s.updated && <p class="soft">A newer version is packed and will be there next time you open the game.</p>}
    </>
  );
}
export function Settings() {
  const s = useStore(systems.profile, (p) => p.settings);
  const [page, setPage] = useState<Page>('sound');
  const fighting = isFighting();
  useEffect(() => { if (!fighting) frameFigure('away'); return () => { if (!fighting) frameFigure('menu'); }; }, []);
  const one = <K extends keyof Rules>(key: K, of: [Rules[K], string][]) => of.map(([v, name]) => <Tag key={name} on={s[key] === v} cue="ui.toggle" onClick={() => systems.set(key, v)}>{name}</Tag>);
  const yes = (key: { [K in keyof Rules]: Rules[K] extends boolean ? K : never }[keyof Rules]) => one(key, [[true, 'On'], [false, 'Off']] as never);
  const slide = (key: 'master' | 'music' | 'effects' | 'ambience', name: string) => <Row name={name}><Slide label={name} value={s[key]} says={`${Math.round(s[key] * 100)} per cent`} set={(v) => systems.set(key, v)} /></Row>;
  return (
    <div class="screen settings">
      <div class="veil" />
      <Surface kind="paper" folded seed={33} class="rules on-paper in-slide">
        <nav aria-label="Settings">{PAGES.map(([id, name]) => <Bare key={id} cue="ui.tab" class={id === page ? 'on' : ''} pressed={id === page} onClick={() => setPage(id)}>{name}</Bare>)}</nav>
        <div class="scroll-y rules-of" key={page}>
          {page === 'sound' && <>{slide('master', 'Everything')}{slide('effects', 'Guns and boots')}{slide('music', 'Music')}{slide('ambience', 'Wind and crows')}<Row name="Silence">{one('mute', [[false, 'Sound'], [true, 'Silent']])}</Row><Row name="Phone on silent" aside="The switch on the side of an iPhone.">{one('ignoreSilent', [[false, 'Be quiet'], [true, 'Play anyway']])}</Row></>}
          {page === 'hands' && <><Row name="Gun hand" aside="Where the iron sits on the glass.">{one('handed', [['right', 'Right'], ['left', 'Left']])}</Row><Row name="Trigger" aside="Let go to fire, or press with the other thumb.">{one('trigger', [['release', 'Let go'], ['button', 'Fire button']])}</Row><Row name="Sights follow the thumb" aside={s.sensitivity < 0.8 ? 'Slowly, for long thumbs' : s.sensitivity > 1.3 ? 'Fast, for small movements' : 'As it was meant'}><Slide label="Sensitivity" value={(s.sensitivity - 0.5) / 1.5} says={`${s.sensitivity.toFixed(2)} times`} set={(v) => systems.set('sensitivity', Math.round((0.5 + v * 1.5) * 100) / 100)} /></Row><Row name="Steadying hand" aside="The sights drag a little over a body.">{one('assist', [[0, 'None'], [0.5, 'Light'], [1, 'Strong']])}</Row><Row name="Name what is in the sights">{yes('zoneLabel')}</Row><Row name="Let the phone buzz">{yes('haptics')}</Row></>}
          {page === 'sight' && <><Row name="Blood">{one('blood', [['full', 'All of it'], ['less', 'Less'], ['off', 'None']])}</Row><Row name="Finishing shots" aside="Slow motion when a shot settles it.">{one('finishers', [['full', 'Slow'], ['short', 'Short'], ['off', 'Off']])}</Row><Row name="Shake">{yes('shake')}</Row><Row name="Full-screen flashes" aside="Turn off if flickering light troubles you.">{yes('flashes')}</Row><Row name="Picture" aside="Plain is kinder to an old phone and its battery.">{one('quality', [['auto', 'By itself'], ['high', 'Fine'], ['low', 'Plain']])}</Row></>}
          {page === 'save' && <Save />}
          {page === 'phone' && <Phone />}
        </div>
        {fighting && <p class="fine soft later">What concerns the duel itself starts with the next one.</p>}
      </Surface>
      <Back class="on-paper" />
    </div>
  );
}
