/**
 * Straight into a duel, for building and testing:
 *   ?duel&env=town&time=dusk&level=8&distance=20&weapon=frontier&boss=widow&seed=7&auto=1&manual=1
 * opening=1 plays the walk-up first. manual=1 stops the clock; tests then call window.__dmd.step(dt). auto=1 lets the bot's thumb play.
 */
import { combatStats } from '../combat';
import { weaponById } from '../content/weapons';
import { DuelScene } from '../duel/scene';
import { bossProfile, drifter } from '../enemies';
import { stage } from '../stage/stage';
import { nav } from './router';
import type { BossId, EnvironmentId, TerritoryId, TimeOfDay } from '../types/common';
import { STANDARD_RULES } from '../types/duel';
import type { Encounter } from '../types/modes';
import type { Settings } from '../types/profile';

const SETTINGS: Settings = { master: 1, music: 1, effects: 1, ambience: 1, mute: false, ignoreSilent: false, haptics: true, handed: 'right', trigger: 'release', sensitivity: 1, assist: 0.5, blood: 'full', finishers: 'full', shake: true, flashes: true, zoneLabel: true, quality: 'auto' };

export async function devDuel(q: URLSearchParams): Promise<void> {
  const territory: TerritoryId = (q.get('territory') as TerritoryId) ?? 'dustwater';
  const weaponId = q.get('weapon') ?? 'frontier';
  let seed = Number(q.get('seed') ?? 7);
  const next = async (): Promise<void> => {
    const enemy = q.has('boss') ? bossProfile(q.get('boss') as BossId) : drifter({ seed, territory, level: Number(q.get('level') ?? 4) });
    const encounter: Encounter = { id: 'dev', mode: 'practice', enemy, environment: (q.get('env') as EnvironmentId) ?? 'town', time: (q.get('time') as TimeOfDay) ?? 'dusk', distance: Number(q.get('distance') ?? 20), territory, rules: STANDARD_RULES, stake: 1 };
    const scene = await DuelScene.create({
      encounter, seed, settings: SETTINGS,
      player: { name: 'Stranger', weaponId, stats: combatStats(weaponById(weaponId)), appearance: { body: q.get('body') === 'female' ? 'female' : 'male', build: 'average', skin: 1, face: 0, hairColor: 2, items: { hat: 'hat.straw-worn', hair: 'hair.shaggy-loose', shirt: 'shirt.work-white', pants: 'pants.work-brown', boots: 'boots.plain-brown', belt: 'belt.plain-leather', buckle: 'buckle.square-brass' } } },
      onOver: (result) => { console.info('RESULT', JSON.stringify({ outcome: result.outcome, how: result.how, zones: result.zones, best: result.bestShotTime })); if (!q.has('manual')) { seed += 1; setTimeout(() => void next(), 900); } },
    });
    stage.show(scene);
    nav.set({ route: { at: 'duel' } });
    if (q.has('manual')) stage.stop();
    (window as unknown as Record<string, unknown>).__dmd = { stage, scene, sim: scene.sim, step: (t: number, dt = 1 / 60) => { for (let i = 0; i < t; i += dt) stage.step(dt); } };
    if (q.has('opening')) scene.begin(); else scene.sim.begin();
  };
  await next();
  (window as unknown as { __ready: boolean }).__ready = true;
}
