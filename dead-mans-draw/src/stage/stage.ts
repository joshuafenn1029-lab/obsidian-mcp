// CONTRACT: the one Pixi application, the one clock, and whichever scene is on.
import 'pixi.js/unsafe-eval';
import { Application, Container } from 'pixi.js';
import { viewport } from './viewport';

export interface Scene {
  readonly root: Container;
  /** `dt` is seconds since the last frame, at most 1/20. */
  update(dt: number): void;
  resize?(w: number, h: number): void;
  /** True while something opaque covers the stage: no updates, no drawing, no battery. */
  hidden?(): boolean;
  destroy(): void;
}

export class Stage {
  readonly app = new Application();
  scene: Scene | null = null;
  /** Smoothed frames per second, for the quality governor and the tests. */
  fps = 60;
  /** Render scale on top of CSS pixels. The governor lowers it on slow phones. */
  private resolution = 2;
  private last = 0;
  private slow = 0;
  private running = false;
  autoQuality = true;

  async init(canvas: HTMLCanvasElement): Promise<void> {
    const v = viewport.get();
    this.resolution = Math.min(v.dpr, 2.5);
    await this.app.init({ canvas, width: v.w, height: v.h, resolution: this.resolution, autoDensity: true, antialias: true, preference: 'webgl', backgroundColor: 0x1a1216, powerPreference: 'high-performance', autoStart: false, sharedTicker: false });
    viewport.subscribe(() => this.fit());
    document.addEventListener('visibilitychange', () => { this.last = 0; });
  }
  private fit(): void {
    const v = viewport.get();
    this.app.renderer.resize(v.w, v.h, this.resolution);
    this.scene?.resize?.(v.w, v.h);
  }
  show(scene: Scene | null): void {
    if (this.scene === scene) return;
    const old = this.scene;
    this.scene = scene;
    if (old) { this.app.stage.removeChild(old.root); old.destroy(); }
    if (scene) { this.app.stage.addChild(scene.root); const v = viewport.get(); scene.resize?.(v.w, v.h); }
  }
  start(): void {
    if (this.running) return;
    this.running = true;
    const frame = (now: number) => {
      if (!this.running) return;
      requestAnimationFrame(frame);
      if (document.hidden) { this.last = 0; return; }
      const dt = this.last ? (now - this.last) / 1000 : 1 / 60;
      this.last = now;
      this.fps += ((dt > 0 ? 1 / dt : 60) - this.fps) * 0.05;
      this.govern(dt);
      this.step(Math.min(dt, 1 / 20));
    };
    requestAnimationFrame(frame);
  }
  /** One frame. Tests call this directly to step time by hand. */
  step(dt: number): void {
    if (this.scene?.hidden?.()) return;
    this.scene?.update(dt);
    this.app.renderer.render(this.app.stage);
  }
  stop(): void { this.running = false; }

  private govern(dt: number): void {
    if (!this.autoQuality) return;
    this.slow = this.slow * 0.98 + (dt > 1 / 45 ? 0.02 : 0);
    if (this.slow > 0.55 && this.resolution > 1.25) { this.resolution = Math.max(1.25, this.resolution - 0.5); this.slow = 0; this.fit(); }
  }
  setResolution(r: number): void { this.resolution = r; this.fit(); }
}
export const stage = new Stage();
