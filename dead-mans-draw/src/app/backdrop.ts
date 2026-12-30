// CONTRACT: the living picture behind the menus: the player's own gunslinger, standing in the street. Owner: lead.
import { Container } from 'pixi.js';
import { CharacterView } from '../character/view';
import { lookOf, skinById, weaponById } from '../content/weapons';
import { Animator, idleIntent, type Gesture } from '../rig/animator';
import { bodySpec } from '../rig/skeleton';
import { Camera } from '../stage/camera';
import { stage, type Scene } from '../stage/stage';
import { viewport } from '../stage/viewport';
import { systems } from '../systems';
import { TERRITORIES } from '../content/world';
import type { EnvironmentId, TimeOfDay } from '../types/common';
import { EnvironmentView } from '../world/view';

/** Where the figure stands and how close the camera is, by kind of screen. `x` is a fraction of the screen width. */
export type Framing = 'menu' | 'closeup' | 'boots' | 'away';
const FRAMES: Record<Framing, { x: number; y: number; zoom: number }> = { menu: { x: 0.27, y: -126, zoom: 1.12 }, closeup: { x: 0.24, y: -178, zoom: 2 }, boots: { x: 0.24, y: -70, zoom: 1.7 }, away: { x: -0.4, y: -128, zoom: 1 } };

class Backdrop implements Scene {
  readonly root = new Container();
  private readonly camera = new Camera();
  private env: EnvironmentView | null = null;
  private view: CharacterView | null = null;
  private animator: Animator | null = null;
  private readonly world = new Container();
  private readonly intent = idleIntent();
  private framing: Framing = 'menu';
  private wearing = '';
  private busy = false;
  private dead = false;
  private away = 0;
  private readonly off: () => void;
  constructor(private readonly place: { env: EnvironmentId; time: TimeOfDay }) {
    this.root.addChild(this.world);
    this.off = systems.profile.subscribe(() => void this.dress());
    void this.build();
  }
  private async build(): Promise<void> {
    const env = await EnvironmentView.load(this.place.env, this.place.time);
    if (this.dead) { env.destroy(); return; }
    this.env = env;
    this.root.addChildAt(env.back, 0);
    this.root.addChild(env.front);
    await this.dress();
    this.frame(true);
  }
  /** Repaints the figure when anything worn has changed. */
  private async dress(): Promise<void> {
    const p = systems.profile.get();
    const key = JSON.stringify([p.appearance, p.weapons.equipped, p.weapons.skins]);
    if (key === this.wearing || this.busy || this.dead) return;
    this.busy = true;
    this.wearing = key;
    const view = await CharacterView.create({ appearance: p.appearance, look: lookOf(weaponById(p.weapons.equipped), skinById(p.weapons.skins[p.weapons.equipped])), facing: 1 });
    this.busy = false;
    if (this.dead) { view.destroy(); return; }
    if (this.env) view.light(this.env.light);
    this.view?.destroy();
    this.view = view;
    this.world.removeChildren();
    this.world.addChild(view.root);
    if (!this.animator || this.animator.body !== bodySpec(p.appearance.body, p.appearance.build)) this.animator = new Animator(bodySpec(p.appearance.body, p.appearance.build), 4);
    this.update(0);
    void this.dress();
  }
  setFraming(f: Framing): void { this.framing = f; this.away = 0; }
  hidden(): boolean { return this.framing === 'away' && this.away > 0.8; }
  gesture(g: Gesture): void { this.animator?.gesture(g); }
  private frame(cut: boolean): void {
    const f = FRAMES[this.framing];
    const v = viewport.get();
    const x = ((0.5 - f.x) * v.w) / (f.zoom * (v.h / 390));
    if (cut) this.camera.cut(x, f.y, f.zoom); else this.camera.look(x, f.y, f.zoom, 5);
  }
  update(dt: number): void {
    if (this.framing === 'away') this.away += dt;
    this.frame(false);
    this.camera.update(dt);
    this.env?.update(dt, this.camera);
    this.camera.apply(this.world, 1);
    if (this.view && this.animator) { this.animator.update(dt, this.intent); this.view.apply(this.animator.solved, this.animator.pose, dt, this.env?.wind ?? 0); }
  }
  destroy(): void { this.dead = true; this.off(); this.view?.destroy(); this.env?.destroy(); this.root.destroy({ children: true }); }
}

/** The menu stands wherever the road has got to. */
function whereabouts(): { env: EnvironmentId; time: TimeOfDay } {
  const { territories } = systems.profile.get();
  const furthest = [...TERRITORIES].reverse().find((t) => territories[t.id]?.open) ?? TERRITORIES[0]!;
  const place = furthest.places[0]!;
  return { env: place.env, time: place.time };
}
let current: Backdrop | null = null;
let standing = '';
let framing: Framing = 'menu';
export function showBackdrop(): void {
  const place = whereabouts();
  const key = `${place.env}/${place.time}`;
  if (current && stage.scene === current && standing === key) return;
  standing = key;
  current = new Backdrop(place);
  current.setFraming(framing);
  stage.show(current);
}
/** Screens say where they want the figure. */
export function frameFigure(f: Framing): void { framing = f; current?.setFraming(f); }
export function figureGesture(g: Gesture): void { current?.gesture(g); }
