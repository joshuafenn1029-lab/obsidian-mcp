/** The whole game between two duels. Every change goes through `edit`: written on a copy, shared back, saved a moment later. */
import { ACHIEVEMENTS } from '../content/achievements';
import { wage } from '../content/contracts';
import { MILESTONES } from '../content/milestones';
import { MODES } from '../content/modes';
import { BOSSES, TERRITORIES } from '../content/world';
import { createStore } from '../core/store';
import type { TerritoryId } from '../types/common';
import type { DuelResult } from '../types/duel';
import type { DuelModeId, Encounter, ModeId, ModeRun, RunStep } from '../types/modes';
import type { Profile, Settings } from '../types/profile';
import type { GameSystems, Settlement, TerritoryView } from '../types/systems';
import { readCode, writeCode } from './code';
import { claim, contractViews, refill } from './contracts';
import { postersBeaten, postersFound } from './counts';
import { earn, money } from './goods';
import { NAMELESS, newProfile } from './newlife';
import * as outfit from './outfit';
import { anew } from './people';
import type { Ports } from './ports';
import { rankOf } from './rank';
import * as registry from './registry';
import { Mender, repairBackstage, repairProfile, settings as mendSettings } from './repair';
import { bossReady, frontier, furthest, practice, type Target } from './roads';
import { begin, canStart, gearOf, nextUp, score, summary, takeSupply, type Run } from './runs';
import { BROKEN, NEWER, readDoc, SAVE_VERSION, Vault, type Reading } from './save';
import { achievementView, award, milestoneView, settle as settleDuel } from './settle';
import { copy, newBackstage, share, type Backstage } from './state';

/** How much older a save may be and still be preferred to a newer one with holes in it. */
const HOUR = 3600e3;
const LONGEST_NAME = 20;
const THE = (name: string): string => name.replace(/^The /, 'the ');

export function createSystems(ports: Ports): GameSystems {
  const birth = (settings?: Settings): Profile => { const p = newProfile({ seed: ports.seed(), now: ports.now(), ...(settings ? { settings } : {}) }); refill(p); return p; };
  const profile = createStore<Profile>(birth());
  let back: Backstage = newBackstage();
  let run: Run | null = null;
  /** Practice runs and abandoned runs do not change the count of duels, so they need something else to differ by. */
  let started = 0;
  let last: Settlement | null = null;
  let loading: Promise<{ isNew: boolean; repaired: boolean }> | null = null;
  /** Whoever is standing in the street stays there until a duel is over. */
  const standing = new Map<string, Encounter>();

  const vault = new Vault({ disk: ports.disk, mirror: ports.mirror, now: ports.now, later: ports.later, compose: () => ({ profile: profile.get(), backstage: back }) });
  profile.subscribe(() => vault.touch());

  function edit<T>(change: (p: Profile) => T): T {
    const before = profile.get();
    const p = copy(before);
    const out = change(p);
    profile.replace(share(before, p));
    vault.touch();
    return out;
  }
  const mend = (raw: unknown): ReturnType<typeof repairProfile> => repairProfile(raw, { seed: ports.seed(), now: ports.now(), rescue: anew });
  /** Somebody else's life, or an earlier moment of this one, takes the stage. */
  function begins(p: Profile, stage: Backstage): void { back = stage; run = null; last = null; standing.clear(); refill(p); profile.replace(p); }

  async function read(): Promise<{ isNew: boolean; repaired: boolean }> {
    let shelves: Reading[] = [];
    try { shelves = await vault.read(); } catch { /* a new game, then */ }
    const lives = shelves.flatMap((r) => (r.kind === 'read' ? [{ ...r, ...mend(r.doc.profile) }] : []));
    for (const r of shelves) { if (r.kind === 'broken') vault.keep(BROKEN, r.text); else if (r.kind === 'read' && r.newer) vault.keep(NEWER, r.text); }
    const newest = lives[0];
    const whole = lives.find((l) => !l.damage.length);
    const chosen = newest && whole && newest.doc.at - whole.doc.at < HOUR ? whole : newest;
    if (chosen?.damage.length) vault.keep(BROKEN, chosen.text);
    vault.open = true;
    if (chosen) begins(chosen.profile, repairBackstage(chosen.doc.backstage));
    vault.touch();
    return { isNew: !chosen, repaired: shelves.some((r) => r.kind === 'broken') || Boolean(chosen?.damage.length) };
  }

  const land = (p: Profile, id: TerritoryId): TerritoryView => {
    const def = TERRITORIES.find((t) => t.id === id)!;
    const t = p.territories[id];
    const before = TERRITORIES.find((x) => x.order === def.order - 1);
    return {
      def, open: t.open, wins: t.wins, toBoss: Math.max(0, def.toBoss - t.wins), bossReady: bossReady(p, def), bossBeaten: t.bossBeaten, postersFound: postersFound(p, id), postersBeaten: postersBeaten(p, id), posters: def.posters,
      lock: t.open || !before ? null : `Beat ${THE(BOSSES.find((b) => b.id === before.boss)!.name)} first.`,
    };
  };
  const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
  function bestOf(p: Profile, mode: ModeId): string | null {
    const b = p.bests;
    switch (mode) {
      case 'endless': return b.endless && `${plural(b.endless.wins, 'win')}, ${Math.round(b.endless.accuracy * 100)} % on target`;
      case 'survival': return b.survival && `Round ${b.survival.round}`;
      case 'distance': return b.distance && `${b.distance.paces} paces`;
      case 'closerange': return b.closerange && `${plural(b.closerange.wins, 'man', 'men')} in ${b.closerange.seconds.toFixed(1)} s`;
      case 'bossrush': return b.bossrush && plural(b.bossrush.bosses, 'boss', 'bosses');
      case 'accuracy': return b.accuracy && `${money(b.accuracy.points)} points`;
      case 'quickdraw': return b.quickdraw && `${b.quickdraw.average.toFixed(3)} s on average`;
      default: return null;
    }
  }

  const idle = (mode: DuelModeId): ModeRun => summary(begin(profile.get(), mode, started));
  /** Prizes for the two games without an opponent, as a share of a good win on the stretch of road the player has reached. */
  function challenge(medal: number, shares: readonly number[], played: boolean, keep: (p: Profile) => boolean) {
    return edit((p) => {
      const coins = played ? Math.round(wage(furthest(p).levels[0]) * (shares[medal] ?? 0)) : 0;
      earn(p, coins);
      const best = keep(p);
      return { coins, best, achievements: award(p, ports.now(), null).views };
    });
  }

  const systems: GameSystems = {
    profile,
    load: () => (loading ??= read()),
    flush: () => vault.flush(),
    reset() { begins(birth(profile.get().settings), newBackstage()); vault.touch(); vault.flush(); },
    exportCode: () => writeCode(JSON.stringify({ v: SAVE_VERSION, at: ports.now(), profile: profile.get(), backstage: back })),
    importCode(code) {
      const text = readCode(code);
      if (!text.ok) return text;
      const r = readDoc(text.json);
      if (r.kind !== 'read') return { ok: false, why: 'The code arrived whole, but there is no game in it.' };
      if (r.newer) return { ok: false, why: 'That code comes from a newer version of the game. Update this one first, then try again.' };
      begins(mend(r.doc.profile).profile, repairBackstage(r.doc.backstage));
      vault.touch();
      vault.flush();
      return { ok: true };
    },

    setName: (name) => edit((p) => { p.name = [...name.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, LONGEST_NAME).join('').trim() || NAMELESS; }),
    setLooks: (patch) => edit((p) => outfit.setLooks(p, patch)),
    items: (slot) => outfit.itemViews(profile.get(), slot),
    wear: (id) => edit((p) => outfit.wear(p, id)),
    takeOff: (slot) => edit((p) => outfit.takeOff(p, slot)),
    saveOutfit: (index) => edit((p) => outfit.saveOutfit(p, index)),
    wearOutfit: (index) => edit((p) => outfit.wearOutfit(p, index)),
    buyItem: (id) => edit((p) => outfit.buyItem(p, id)),

    weapons: () => outfit.weaponViews(profile.get()),
    equipWeapon: (id) => edit((p) => outfit.equip(p, id)),
    buyWeapon: (id) => edit((p) => outfit.buyWeapon(p, id)),
    skins: () => outfit.skinViews(profile.get()),
    applySkin: (weaponId, skinId) => edit((p) => outfit.applySkin(p, weaponId, skinId)),
    playerStats: () => outfit.playerStats(profile.get(), back, gearOf(run)),
    upgrades: () => outfit.upgradeViews(profile.get()),
    buyUpgrade: (id) => edit((p) => outfit.buyUpgrade(p, id)),

    territories: () => TERRITORIES.map((t) => land(profile.get(), t.id)),
    frontier(territory: TerritoryId, target?: Target) {
      const p = profile.get();
      const key = `${p.stats.duels}/${territory}/${JSON.stringify(target ?? null)}`;
      const waiting = standing.get(key);
      if (waiting) return waiting;
      standing.clear();
      const e = frontier(p, back, ports.local(), territory, target);
      standing.set(key, e);
      return e;
    },
    modes: () => { const p = profile.get(); return MODES.map((m) => ({ def: { id: m.id, name: m.name, pitch: m.pitch, lock: m.lock }, open: m.opens(p), best: bestOf(p, m.id) })); },
    startRun(mode): RunStep {
      const p = profile.get();
      run = null;
      started += 1;
      if (mode === 'frontier') return { kind: 'next', encounter: systems.frontier(furthest(p).id) };
      const next = begin(p, mode, started);
      if (mode === 'practice') return { kind: 'next', encounter: practice(p, back, next.seed) };
      const encounter = canStart(p, mode) ? nextUp(p, back, next) : null;
      if (!encounter) return { kind: 'end', won: false, run: summary(next), best: false };
      run = next;
      return { kind: 'next', encounter };
    },
    chooseBoon(id): RunStep {
      if (!run?.pack) return { kind: 'end', won: false, run: idle('survival'), best: false };
      takeSupply(run, id);
      const encounter = nextUp(profile.get(), back, run);
      return encounter ? { kind: 'next', encounter } : { kind: 'end', won: true, run: summary(run), best: run.record };
    },
    abandonRun() {
      const left = run;
      run = null;
      if (left) edit((p) => score(p, left, true));
      return left && summary(left);
    },
    meet: (encounter) => edit((p) => registry.meet(p, encounter, ports.now())),
    settle(encounter: Encounter, result: DuelResult) {
      if (last && last.encounter === encounter && last.result === result) return last;
      // The rules get copies of everything they may change, so a duel is either settled whole or not at all.
      const stage = structuredClone(back);
      const trip = structuredClone(run);
      const settlement = edit((p) => settleDuel({ p, back: stage, run: trip, now: ports.now(), minute: ports.local().minute }, encounter, result));
      back = stage;
      run = settlement.step.kind === 'end' ? null : trip;
      if (encounter.mode !== 'practice') standing.clear();
      last = settlement;
      vault.touch();
      // There is something to lose now.
      if (!profile.get().seen['storage.asked']) { ports.persist(); systems.see('storage.asked'); }
      return settlement;
    },
    settleGallery: (s) => challenge(s.medal, [0.15, 0.3, 0.5, 0.8], s.points > 0, (p) => {
      const was = p.bests.accuracy;
      const better = s.points > (was?.points ?? 0);
      if (s.points > 0) p.bests.accuracy = { points: Math.max(s.points, was?.points ?? 0), medal: Math.max(s.medal, was?.medal ?? 0) };
      return better;
    }),
    settleQuickdraw: (s) => challenge(s.medal, [0.1, 0.2, 0.35, 0.55], s.times.length > 0, (p) => {
      const was = p.bests.quickdraw;
      if (s.best === null || s.average === null) return false;
      p.bests.quickdraw = { best: Math.min(s.best, was?.best ?? Infinity), average: Math.min(s.average, was?.average ?? Infinity), medal: Math.max(s.medal, was?.medal ?? 0) };
      return s.average < (was?.average ?? Infinity);
    }),

    board: (filter) => registry.board(profile.get(), filter),
    poster: (id) => registry.poster(profile.get(), id),
    markPosterSeen: (id) => edit((p) => { const r = p.registry[id]; if (r?.fresh) p.registry[id] = { ...r, fresh: false }; }),
    markStampSeen: (id) => edit((p) => { const r = p.registry[id]; if (r && !r.stampSeen) p.registry[id] = { ...r, stampSeen: true }; }),
    registryTotals: () => registry.totals(profile.get()),
    contracts: () => contractViews(profile.get()),
    claimContract: (id) => edit((p) => claim(p, id)),
    milestones: () => MILESTONES.map((m) => milestoneView(profile.get(), m)),

    rank: () => rankOf(profile.get().notoriety),
    stats: () => profile.get().stats,
    bests: () => profile.get().bests,
    achievements: () => ACHIEVEMENTS.map((a) => achievementView(profile.get(), a)),
    markFresh: (id, fresh) => edit((p) => { p.fresh = p.fresh.filter((x) => x !== id); if (fresh) p.fresh.push(id); }),

    settings: () => profile.get().settings,
    set: (key, value) => edit((p) => { p.settings = { ...p.settings, [key]: mendSettings(new Mender(), { ...p.settings, [key]: value })[key] }; }),
    see: (flag) => edit((p) => { p.seen[flag] = true; }),
    hasSeen: (flag) => Boolean(profile.get().seen[flag]),
  };
  return systems;
}
