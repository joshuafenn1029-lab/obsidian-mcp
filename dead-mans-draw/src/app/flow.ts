// CONTRACT: what buttons do. Screens call these; they open the right screen, stage the right scene and settle the result.
import { audio } from '../audio';
import { createGallery, createQuickdraw, type ChallengeScene } from '../challenge';
import { challengeHud } from '../challenge/hud';
import { hud } from '../duel/hud';
import { DuelScene } from '../duel/scene';
import { stage } from '../stage/stage';
import { systems } from '../systems';
import type { TerritoryId } from '../types/common';
import type { DuelResult } from '../types/duel';
import type { DuelModeId, Encounter, RunStep } from '../types/modes';
import type { Settlement } from '../types/systems';
import { ENVIRONMENTS } from '../content/world';
import { go, home, nav, swap } from './router';
import { showBackdrop } from './backdrop';

let duel: DuelScene | null = null;
let challenge: ChallengeScene | null = null;
let last: Encounter | null = null;

const player = () => {
  const p = systems.profile.get();
  const skinId = p.weapons.skins[p.weapons.equipped];
  return { name: p.name, appearance: p.appearance, stats: systems.playerStats(), weaponId: p.weapons.equipped, ...(skinId ? { skinId } : {}) };
};

/** The tap on the title: sound may start now, and somebody walks into the street. */
export function enterGame(): void {
  audio.unlock();
  audio.music('menu');
  audio.ambience('town');
  showBackdrop();
  if (systems.hasSeen('arrived')) home();
  else swap({ at: 'arrival' });
}
/** The newcomer has a name and a face. The first lesson is a man who has forgotten to load. */
export function finishArrival(): void {
  systems.see('arrived');
  home();
  startRun('practice');
}

/** A frontier duel: whoever the road brings, somebody from the board, or the boss. Shows the introduction. */
export function challengeTerritory(territory: TerritoryId, target?: { boss: true } | { enemyId: string }): void { introduce(systems.frontier(territory, target)); }
/** Starts endless, survival, distance, close range, boss rush or practice. */
export function startRun(mode: DuelModeId): void { take(systems.startRun(mode)); }
export function pickBoon(id: string): void { take(systems.chooseBoon(id)); }
export function abandonRun(): void { systems.abandonRun(); leaveDuel(); home({ at: 'modes' }); }

function introduce(encounter: Encounter): void {
  last = encounter;
  const seen = systems.meet(encounter);
  const route = { at: 'versus' as const, encounter, isNew: seen.isNew, legendary: seen.legendary };
  // The scene is built while the introduction is on screen, so the duel starts without a wait.
  void prepare(encounter);
  if (['versus', 'outcome', 'rewards', 'boons', 'duel'].includes(nav.get().route.at)) swap(route); else go(route);
}
let preparing: Promise<DuelScene> | null = null;
function prepare(encounter: Encounter): Promise<DuelScene> {
  const p = systems.profile.get();
  const record = p.registry[encounter.enemy.id];
  audio.ambience(ENVIRONMENTS[encounter.environment].ambience as never);
  audio.music(encounter.enemy.bossId === 'last-reckoning' ? 'final' : encounter.enemy.kind === 'boss' ? 'boss' : 'duel');
  return (preparing = DuelScene.create({
    encounter, player: player(), settings: systems.settings(),
    familiarity: Math.min(1, ((record?.wins ?? 0) + (record?.losses ?? 0)) / 6),
    shadow: { name: p.name, appearance: p.appearance, weaponId: p.weapons.equipped, bestShot: p.stats.fastestShot },
    onOver: (result) => finish(encounter, result),
  }));
}
/** The introduction is over (or was tapped away): into the street. */
export async function faceOff(): Promise<void> {
  if (!last) return;
  const scene = await (preparing ?? prepare(last));
  preparing = null;
  duel = scene;
  stage.show(scene);
  swap({ at: 'duel' });
  scene.begin();
}
function finish(encounter: Encounter, result: DuelResult): void {
  const settlement = systems.settle(encounter, result);
  audio.setTension(0);
  // A lap of honour is for people with a name.
  if (result.outcome === 'win' && (encounter.enemy.kind === 'boss' || encounter.enemy.kind === 'legendary')) audio.music('victory-lap');
  swap({ at: 'outcome', settlement });
}
/** After the outcome screen: rewards if there are any, otherwise whatever comes next. */
export function afterOutcome(s: Settlement): void { if (s.drops.length || s.milestones.length || s.contracts.some((c) => c.done)) swap({ at: 'rewards', settlement: s }); else afterRewards(s); }
export function afterRewards(s: Settlement): void {
  if (s.encounter.mode !== 'frontier' && s.encounter.mode !== 'practice') { take(s.step); return; }
  leaveDuel();
  // A lesson ends at the signpost: from there the road is the player's own.
  if (s.encounter.mode === 'practice') { home(); return; }
  home({ at: 'map' });
  go({ at: 'territory', id: s.encounter.territory });
}
/** Same opponent, same street. */
export function rematch(): void { if (last) { leaveDuel(); introduce({ ...last, id: `${last.id}+` }); } }
function take(step: RunStep): void {
  if (step.kind === 'next') { introduce(step.encounter); return; }
  if (step.kind === 'choose') { swap({ at: 'boons', boons: step.boons, run: step.run }); return; }
  leaveDuel();
  swap({ at: 'run-over', run: step.run, won: step.won, best: step.best });
}
export function leaveDuel(): void {
  duel = null;
  challenge = null;
  // Built for an introduction that nobody followed: put it away when it is done.
  void preparing?.then((scene) => { if (stage.scene !== scene) scene.destroy(); }).catch(() => {});
  preparing = null;
  audio.ambience('town');
  audio.music('menu');
  showBackdrop();
}

export async function startGallery(): Promise<void> {
  challenge = await createGallery({ player: player(), settings: systems.settings(), onOver: (score) => { const r = systems.settleGallery(score); leaveDuel(); swap({ at: 'gallery-over', score, coins: r.coins, best: r.best }); } });
  stage.show(challenge);
  go({ at: 'gallery' });
}
export async function startQuickdraw(): Promise<void> {
  challenge = await createQuickdraw({ player: player(), settings: systems.settings(), onOver: (score) => { const r = systems.settleQuickdraw(score); leaveDuel(); swap({ at: 'quickdraw-over', score, coins: r.coins, best: r.best }); } });
  stage.show(challenge);
  go({ at: 'quickdraw' });
}

export const isFighting = (): boolean => Boolean(duel && hud.get().on) || Boolean(challenge && challengeHud.get().on);
export function pause(on: boolean): void { duel?.setPaused(on); challenge?.setPaused(on); if (challenge) challengeHud.set({ paused: on }); }
/** The separate trigger button. */
export const pullTrigger = (): void => duel?.fire();
/** Leaves in the middle of it. In the frontier that counts as a loss; nobody respects a man who runs. */
export function walkAway(): void {
  const wasRun = last && last.mode !== 'frontier' && last.mode !== 'practice' && duel;
  if (challenge) { leaveDuel(); home({ at: 'modes' }); return; }
  if (wasRun) { abandonRun(); return; }
  const result = last?.mode === 'frontier' ? duel?.quit() : null;
  if (last && result) systems.settle(last, result);
  leaveDuel();
  home({ at: 'map' });
}
