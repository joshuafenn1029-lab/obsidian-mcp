import { stage } from './stage/stage';
import { watchViewport } from './stage/viewport';
import { mountUi } from './ui/root';

async function boot(): Promise<void> {
  watchViewport();
  await stage.init(document.getElementById('stage') as HTMLCanvasElement);
  mountUi();
  stage.start();
  const params = new URLSearchParams(location.search);
  if (params.has('duel') || import.meta.env.DEV || params.has('dev')) {
    const { devDuel } = await import('./app/dev');
    if (params.has('duel') || !params.has('app')) await devDuel(params);
  }
}
void boot();
