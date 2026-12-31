// CONTRACT: `mountUi`. Owner of everything else in src/ui: UI/UX.
import '@fontsource/sancreek/latin-400.css';
import '@fontsource/arbutus-slab/latin-400.css';
import '@fontsource/la-belle-aurore/latin-400.css';
import './style/base.css';
import { render, type ComponentType } from 'preact';
import { useEffect } from 'preact/hooks';
import { isFighting, pause } from '../app/flow';
import { back, nav, type Route } from '../app/router';
import { challengeHud } from '../challenge/hud';
import { hud } from '../duel/hud';
import { type } from './art/print';
import { loadMaterials, loadSprites } from './art/textures';
import { useStore } from './hooks';
import { Hud } from './hud/Hud';
import { installGlide } from './kit/glide';
import { installPress } from './kit/press';
import { hushTip, said } from './kit/say';
import { Say } from './kit/Say';
import { SCREENS } from './screens';

/** A new key turns the page: the old screen goes, the new one arrives. */
function keyOf(r: Route): string {
  if ('encounter' in r) return `${r.at}/${r.encounter.id}`;
  if ('settlement' in r) return `${r.at}/${r.settlement.encounter.id}`;
  return 'id' in r && r.id && r.at !== 'weapons' ? `${r.at}/${r.id}` : r.at;
}
/** Escape goes one page back, except from these. */
const NO_WAY_BACK: Route['at'][] = ['loading', 'title', 'arrival', 'menu', 'versus', 'duel', 'outcome', 'rewards', 'boons', 'run-over', 'gallery', 'gallery-over', 'quickdraw', 'quickdraw-over'];
function App() {
  const { route, dir } = useStore(nav);
  const Screen = SCREENS[route.at] as ComponentType<Route>;
  const key = keyOf(route);
  useEffect(() => { hushTip(); }, [key]);
  return <><div class="page" key={key} data-dir={dir} data-at={route.at}><Screen {...route} /></div><Hud /><Say /></>;
}
function onKey(e: KeyboardEvent): void {
  if (e.key !== 'Escape' || said.get().question) return;
  const { at } = nav.get().route;
  if (isFighting()) { if (at === 'settings') back(); else pause(!(hud.get().paused || challengeHud.get().paused)); return; }
  if (!NO_WAY_BACK.includes(at)) back();
}
export function mountUi(): void {
  const el = document.getElementById('ui');
  if (!el) return;
  void loadSprites(); void loadMaterials(); void type();
  installGlide(el);
  installPress(el);
  document.addEventListener('keydown', onKey);
  render(<App />, el);
}
