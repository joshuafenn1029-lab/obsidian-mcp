// CONTRACT: a place to fight in. Placeholder painting until the environment artist replaces the insides.
import { Container, Graphics } from 'pixi.js';
import type { Vec } from '../core/math';
import type { EnvironmentId, TimeOfDay } from '../types/common';
import type { Camera } from '../stage/camera';
import type { SceneLight } from '../character/view';

export class EnvironmentView {
  /** Behind the duelists, placed by itself every frame through `update`. */
  readonly back = new Container();
  /** In front of them. */
  readonly front = new Container();
  light: SceneLight = { tint: 0xffffff, rim: 0xffe0a3, rimStrength: 0.5, shadow: 0x241527, shadowAlpha: 0.35 };
  /** -1 to 1, for cloth, smoke and dust. */
  wind = 0.3;
  private readonly sky = new Container();
  private readonly far = new Container();
  private readonly ground = new Container();

  static async load(id: EnvironmentId, time: TimeOfDay): Promise<EnvironmentView> { return new EnvironmentView(id, time); }
  private constructor(readonly id: EnvironmentId, readonly time: TimeOfDay) {
    const night = time === 'night';
    const bands = night ? [0x16203a, 0x22304f, 0x3a4766] : [0xc9713a, 0xe09a4f, 0xf1c677];
    this.sky.addChild(new Graphics().rect(-1600, -900, 3200, 560).fill(bands[0]!).rect(-1600, -340, 3200, 150).fill(bands[1]!).rect(-1600, -190, 3200, 500).fill(bands[2]!).circle(0, -150, 46).fill(night ? 0xe8ecf2 : 0xfff0c4));
    this.far.addChild(new Graphics().poly([-1600, 0, -900, -60, -520, -170, -360, -170, -300, -60, 200, -46, 300, -130, 520, -130, 600, -40, 1600, 0]).fill(night ? 0x25304a : 0xa4583a));
    this.ground.addChild(new Graphics().rect(-2000, -14, 4000, 700).fill(night ? 0x4b4a58 : 0xb98a55).rect(-2000, -14, 4000, 3).fill(night ? 0x5e5d6e : 0xd2a86c));
    this.back.addChild(this.sky, this.far, this.ground);
  }
  update(_dt: number, camera: Camera): void {
    camera.apply(this.sky, 0.08);
    camera.apply(this.far, 0.35);
    camera.apply(this.ground, 1);
  }
  /** The world reacts to the signal: the bell swings, the crow goes up. */
  signal(): void {}
  /** A bullet that missed hits the scenery here. Returns what it struck, for the sound and the splinters. */
  strike(at: Vec): 'dirt' | 'wood' | 'glass' | 'metal' | 'air' { return at.y > -8 ? 'dirt' : 'air'; }
  /** 0-1: how much of it is left when the lamps go out. */
  dim(_amount: number): void {}
  destroy(): void { this.back.destroy({ children: true }); this.front.destroy({ children: true }); }
}
