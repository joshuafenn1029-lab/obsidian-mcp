// CONTRACT (constructor, `timeScale`, `busy`, `update`). Owner of the insides: animation.
// Decides how fast time runs and where the camera looks when something worth seeing happens.
import { approach, lerp } from '../core/math';
import type { DuelSim } from '../combat';
import type { CharacterView } from '../character/view';
import type { Fx } from '../fx';
import type { Camera } from '../stage/camera';
import type { Settings } from '../types/profile';
import type { WeaponDef } from '../types/weapons';
import type { EnvironmentView } from '../world/view';

export interface DirectorDeps {
  sim: DuelSim; camera: Camera; fx: Fx; env: EnvironmentView;
  views: { player: CharacterView; enemy: CharacterView };
  settings: Settings;
  weapon: WeaponDef;
  /** Replaces the whole painted world with one flat colour behind the figures; null brings it back. */
  backdrop(color: number | null): void;
}

export class Director {
  /** Multiplies the time the simulation, the effects and the cloth receive. */
  timeScale = 1;
  /** A sequence owns the camera; the scene keeps its hands off. */
  busy = false;
  private want = 1;
  private hold = 0;
  private panel = 0;
  private follow: { from: { x: number; y: number }; to: { x: number; y: number }; t: number; flight: number } | null = null;

  constructor(private readonly d: DirectorDeps) {
    const short = d.settings.finishers !== 'full';
    d.sim.events.on('shot', (e) => {
      if (e.by !== 'player' || !e.outcome.lethal || d.settings.finishers === 'off') return;
      this.busy = true;
      this.want = short ? 0.3 : 0.09;
      this.timeScale = this.want;
      this.hold = short ? 0.5 : 1.7;
      this.follow = { from: e.from, to: e.to, t: 0, flight: e.flight };
    });
    d.sim.events.on('impact', ({ hit }) => {
      if (hit.by !== 'player' || !hit.lethal || !this.busy) return;
      this.follow = null;
      d.camera.look(hit.at.x - 10, hit.at.y + 12, 2.1, 12);
      this.want = 0.16;
      if (!short && hit.quality > 0.62) { this.panel = 0.34; d.backdrop(0xa3120f); d.views.player.silhouette(0x140c10); d.views.enemy.silhouette(0x140c10); }
    });
  }

  /** The player has seen enough: everything back to normal at once. Safe to call at any time. */
  skip(): void {
    if (!this.busy) return;
    this.follow = null;
    this.hold = 0;
    this.want = this.timeScale = 1;
    this.busy = false;
    if (this.panel > 0) this.panel = 1e-6;
  }

  update(dt: number): void {
    const { camera, sim } = this.d;
    if (this.follow) {
      this.follow.t += dt * this.timeScale;
      const t = Math.min(1, this.follow.t / this.follow.flight);
      camera.look(lerp(this.follow.from.x, this.follow.to.x, t), lerp(this.follow.from.y, this.follow.to.y, t), 1.9, 9);
    }
    if (this.panel > 0 && (this.panel -= dt) <= 0) { this.d.backdrop(null); this.d.views.player.silhouette(null); this.d.views.enemy.silhouette(null); }
    if (this.busy && (this.hold -= dt) <= 0) { this.want = 1; if (this.timeScale > 0.9) this.busy = false; }
    this.timeScale = approach(this.timeScale, this.want, this.want < this.timeScale ? 30 : 3.2, dt);
    void sim;
  }
}
