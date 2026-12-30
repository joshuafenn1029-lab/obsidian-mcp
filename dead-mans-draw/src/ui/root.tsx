// CONTRACT: `mountUi`. Owner of everything else in src/ui: UI/UX.
import { render } from 'preact';
import { Hud } from './hud/Hud';

export function mountUi(): void {
  const el = document.getElementById('ui');
  if (el) render(<Hud />, el);
}
