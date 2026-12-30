import { isFighting, pause } from './app/flow';
import { swap } from './app/router';
import { audio } from './audio';
import { keepAwake, startPwa } from './pwa';
import { stage } from './stage/stage';
import { watchViewport } from './stage/viewport';
import { systems } from './systems';
import { hud } from './duel/hud';
import { mountUi } from './ui/root';

const params = new URLSearchParams(location.search);

async function boot(): Promise<void> {
  watchViewport();
  startPwa();
  await stage.init(document.getElementById('stage') as HTMLCanvasElement);
  mountUi();
  stage.start();
  watchLeaving();
  if (params.has('duel')) { const { devDuel } = await import('./app/dev'); await devDuel(params); return; }

  await systems.load();
  const applySound = () => audio.apply(systems.settings());
  applySound();
  let settings = systems.settings();
  systems.profile.subscribe((p) => { if (p.settings !== settings) { settings = p.settings; applySound(); stage.autoQuality = settings.quality === 'auto'; if (settings.quality !== 'auto') stage.setResolution(settings.quality === 'high' ? Math.min(3, devicePixelRatio) : 1.25); } });
  // The cover needs its lettering; three seconds is as long as anybody should wait for it.
  await Promise.race([Promise.all([document.fonts?.ready, audio.prepare()]), new Promise((r) => setTimeout(r, 3000))]);
  swap({ at: 'title' });
  (window as unknown as { __ready: boolean }).__ready = true;
}

/** A call, a message, the lock screen: the exchange starts over and nothing is lost. */
function watchLeaving(): void {
  const away = () => { if (isFighting()) pause(true); audio.suspend(); try { systems.flush(); } catch { /* nothing loaded yet */ } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else audio.resume(); });
  window.addEventListener('pagehide', away);
  hud.subscribe((h, was) => { if (h.on !== was.on) void keepAwake(h.on); });
  // Pinch and double-tap zoom belong to web pages.
  for (const type of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', (e) => e.preventDefault());
}

boot().catch((error: unknown) => {
  console.error(error);
  const ui = document.getElementById('ui');
  if (ui) { ui.style.cssText = 'display:grid;place-content:center;text-align:center;padding:2rem;color:#e6dcc4;font:1.1rem/1.5 Georgia,serif;pointer-events:auto'; ui.textContent = 'The gun jammed before the game could start. Close it, open it again, and make sure your browser is up to date.'; }
});
