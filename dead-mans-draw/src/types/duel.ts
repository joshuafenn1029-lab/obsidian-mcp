// CONTRACT: everything that crosses the border of the duel simulation (src/combat). The simulation is pure: no DOM, no Pixi, no clock of its own.
import type { Vec } from '../core/math';
import type { BodyType, Build } from './appearance';
import type { Side, SignalId } from './common';
import type { PassiveId } from './weapons';

/* ------------------------------------------------------------------ bodies */

/** Where a bullet can land on a person. `arm`/`leg` N is the one nearer the camera: a healthy fighter draws with N. */
export type HitPart = 'head' | 'chest' | 'stomach' | 'armN' | 'armF' | 'legN' | 'legF' | 'hat' | 'gun';
/** The same thing said the way the rules care about it. */
export type Zone = 'head' | 'chest' | 'stomach' | 'gunArm' | 'offArm' | 'leg' | 'hat' | 'gun' | 'miss';
export const BODY_ZONES = ['head', 'chest', 'stomach', 'gunArm', 'offArm', 'leg'] as const satisfies readonly Zone[];

export interface Wounds {
  head: number;
  chest: number;
  stomach: number;
  /** Physical arms and legs, not "gun arm": a man who switches hands keeps his wounds where they are. */
  armN: number;
  armF: number;
  legN: number;
  legF: number;
  /** 0-100. At 100 the body gives up even though no single wound was mortal. */
  trauma: number;
}
export const NO_WOUNDS: Wounds = { head: 0, chest: 0, stomach: 0, armN: 0, armF: 0, legN: 0, legF: 0, trauma: 0 };

/* ----------------------------------------------------------- what they bring */

/** Finished numbers: weapon + upgrades + passives + mode rules. Built by src/combat/stats.ts. Lengths are in world units (a head is 31 wide). */
export interface CombatStats {
  /** Seconds from the holster to level with a steady nerve. */
  drawTime: number;
  /** Radius of the shot circle with a settled hand at 20 paces. */
  spread: number;
  /** Radius the instant the gun comes level. */
  hipSpread: number;
  /** Seconds for the circle to close from hip to settled. */
  focusTime: number;
  /** How far the barrel wanders. */
  sway: number;
  /** How far the sights follow the thumb; 1 is normal. */
  aimSpeed: number;
  /** 0-1: how much of the kick reaches the next exchange. */
  recoil: number;
  /** Paces before distance starts to open the circle. */
  range: number;
  /** Multiplies the trauma of wounds that do not kill. */
  power: number;
  /** Seconds of holding the grip until the nerve is steady. */
  nerveTime: number;
  /** Seconds the nerve stays steady before the hand starts to shake. */
  nerveHold: number;
  /** 0-1: trauma shrugged off from wounds that do not kill. Never saves anyone from a head or chest shot. */
  toughness: number;
  reloadTime: number;
  passive: PassiveId;
}

export interface Traits {
  /** Hits a zone swallows before it counts: { chest: 1 } is a stove lid under the shirt. */
  armor?: Partial<Record<Zone, number>>;
  /** Times he gets back up after a mortal wound that was not to the head. */
  undying?: number;
  /** Extra shots in the same exchange: a second gun up the sleeve. */
  secondGun?: number;
  /** Never settles: the whole body rocks this many units. */
  sway?: number;
  /** 0-1: chance to pull the trigger although already dead on his feet. */
  lastBreath?: number;
  /** 0-1: how little being hit or shot at disturbs him. */
  composure?: number;
}

/** Things done to the player's senses. The simulation applies what touches aim and timing; duel, fx and audio show the rest. */
export type TrickId = 'sand' | 'glint' | 'dark' | 'rope' | 'card' | 'smoke' | 'heartbeat' | 'fake-signal' | 'mirror';

export type FakeKind = 'twitch' | 'reach' | 'shout' | 'step' | 'signal';

/** What an enemy means to do in one exchange. Written by his brain (src/enemies) before the exchange starts. */
export interface ExchangePlan {
  /** Seconds from the signal until his hand moves. */
  reaction: number;
  drawTime: number;
  /** Seconds from gun level to trigger. */
  aimTime: number;
  target: Zone;
  /** Standard deviation of his shot around the target, in units at 20 paces. */
  error: number;
  /** Tries to make the player jump early. `at` is a fraction of the wait, 0-1. */
  fakes: { at: number; kind: FakeKind }[];
  /** He goes before the signal. The signal is forced at the moment his hand moves, this fraction into the wait. */
  dirtyAt?: number;
  tricks: TrickId[];
  /** He never fires at all (too drunk, frozen, empty chamber). */
  misfire?: boolean;
  /** Shown over the scene at the start of the exchange, e.g. the card Red Jack turned. */
  banner?: string;
}

export interface BrainView {
  exchange: number;
  exchanges: number;
  distance: number;
  own: Wounds;
  foe: Wounds;
  /** The hand he will use. */
  hand: 'N' | 'F';
  /** The player's signal-to-shot times so far, fouls included as they happened. */
  playerTimes: number[];
  playerFouls: number;
  lastEnemyZone: Zone | null;
}
export interface Brain { plan(view: BrainView): ExchangePlan }

/** How somebody carries himself. Acting only, no rules. */
export type Posture = 'upright' | 'slouched' | 'coiled' | 'swaggering' | 'stiff' | 'drunk';

export interface DuelistSetup {
  name: string;
  body: BodyType;
  build: Build;
  hasHat: boolean;
  /** Left out: one is picked from the seed. */
  style?: Posture;
  stats: CombatStats;
  traits: Traits;
  wounds?: Partial<Wounds>;
}

export interface DuelRules {
  exchanges: number;
  bullets: number;
  /** Seconds, shortest and longest, before the signal. */
  wait: [number, number];
  /** Seconds the player still has once the enemy is spent. */
  grace: number;
  /** Tutorial: the enemy never fires. */
  harmless?: boolean;
}
export const STANDARD_RULES: DuelRules = { exchanges: 3, bullets: 3, wait: [2.2, 6.2], grace: 1.25 };

/** Player preferences that reach into the simulation. */
export interface AimOptions {
  /** Units of sight travel per CSS pixel of thumb travel at camera zoom 1. */
  sensitivity: number;
  /** 0 none, 1 generous: the sights drag a little while they are over a body. */
  assist: number;
  /** 'release' fires when the thumb lifts; 'button' keeps the gun up until fire() is called. */
  trigger: 'release' | 'button';
}

export interface DuelConfig {
  seed: number;
  player: DuelistSetup;
  enemy: DuelistSetup & { brain: Brain };
  /** Paces. 8 is spitting distance, 20 is a proper duel, 60 is showing off. */
  distance: number;
  signal: SignalId;
  rules: DuelRules;
  aim: AimOptions;
}

/* ------------------------------------------------------------ what happens */

export type DuelPhase = 'waiting' | 'standoff' | 'draw' | 'aftermath' | 'over';

/** waiting: hands loose. hover: hand over the iron. The rest is what it says. */
export type GunState = 'waiting' | 'hover' | 'fumble' | 'drawing' | 'aiming' | 'fired' | 'lost' | 'holstering' | 'down';

export interface Impact {
  shot: number;
  by: Side;
  victim: Side;
  zone: Zone;
  /** Which physical part was struck, for wounds and decals. Null on a miss. */
  part: HitPart | null;
  /** World position. */
  at: Vec;
  /** The same point in the victim's own space (facing right, feet at 0,0). */
  local: Vec;
  /** Where the bullet came from, world space. */
  from: Vec;
  /** It clanged off something under the shirt. */
  armored: boolean;
  /** This wound ends the duel for the victim. */
  lethal: boolean;
  /** Mortal wound, but he gets back up. */
  undying: boolean;
  trauma: number;
  /** 0-1: how fine a shot it was. The kill-cam and the coin bonus feed on it. */
  quality: number;
}

export type DownManner = 'killed' | 'bled-out' | 'yielded';

export type DuelEvent =
  | { type: 'exchange'; n: number; plan: ExchangePlan }
  | { type: 'grip'; on: boolean }
  | { type: 'nerve'; state: 'steady' | 'shaking' }
  | { type: 'fake'; kind: FakeKind }
  | { type: 'trick'; trick: TrickId }
  | { type: 'signal'; dirty: boolean }
  | { type: 'foul'; count: number; bulletLost: boolean; /** The gun he carries lets the first one go. */ forgiven?: boolean }
  | { type: 'draw'; by: Side; reaction: number }
  | { type: 'level'; by: Side }
  | { type: 'shot'; id: number; by: Side; from: Vec; to: Vec; flight: number; hip: boolean; outcome: Impact }
  | { type: 'impact'; hit: Impact }
  | { type: 'gun-lost'; who: Side; why: 'arm' | 'gun' | 'stomach' }
  | { type: 'hands-switched'; who: Side; hand: 'N' | 'F' }
  | { type: 'hat-off'; who: Side; vel: Vec }
  | { type: 'kneel'; who: Side }
  | { type: 'doubled'; who: Side }
  | { type: 'rise'; who: Side }
  /** A part of somebody met the ground, at the moment the picture shows it. Sound, dust and the buzz in the hand follow this. */
  | { type: 'contact'; who: Side; what: 'foot' | 'knee' | 'hand' | 'body' | 'head'; at: Vec; power: number }
  | { type: 'click'; by: Side }
  | { type: 'exchange-over'; n: number }
  | { type: 'down'; who: Side; manner: DownManner; zone: Zone }
  | { type: 'over'; result: DuelResult };

export interface ExchangeRecord {
  n: number;
  /** Seconds from the signal to the hand moving, null if it never did. */
  reaction: number | null;
  /** Seconds from the signal to the shot. */
  shotTime: number | null;
  zone: Zone | null;
  enemyShotTime: number | null;
  enemyZone: Zone | null;
  foul: boolean;
  /** Nerve at the signal, 0-1. */
  nerve: number;
}

export interface DuelResult {
  outcome: 'win' | 'loss' | 'draw';
  /** 'dead-mans-draw': both mortally hit in the same exchange. 'stalemate': three exchanges, nobody clearly better off. */
  how: 'killed' | 'bled-out' | 'yielded' | 'outlasted' | 'stalemate' | 'dead-mans-draw' | 'quit';
  exchanges: ExchangeRecord[];
  shots: number;
  hits: number;
  zones: Zone[];
  headshots: number;
  bestReaction: number | null;
  bestShotTime: number | null;
  fouls: number;
  hatShot: boolean;
  disarmed: boolean;
  /** Won without a scratch. */
  untouched: boolean;
  /** The best single shot, 0-1. */
  quality: number;
  playerWounds: Wounds;
  enemyWounds: Wounds;
  bulletsLeft: number;
  distance: number;
  duration: number;
}
