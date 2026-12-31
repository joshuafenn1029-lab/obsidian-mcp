/** The Quick-Draw Drill on the stage: hold, wait, pull, aim, let go. Seven times, against a bottle and yourself. */
import { audio } from '../audio';
import { ENVIRONMENTS, SIGNALS } from '../content/world';
import { freshSeed } from '../core/rng';
import type { GripMode } from '../duel/sights';
import type { QuickdrawScore } from '../types/modes';
import { SHOOTER } from './gallery';
import { challengeHud } from './hud';
import type { ChallengeOptions } from './index';
import { DRAWS, Drill, type DrillEvent } from './quickdraw';
import { RangeScene, type Cast } from './scene';
import { bottle, postOnly, stump } from './targets';

export const PLACE = { env: 'badlands', time: 'dusk' } as const;
/** In words, by the whole time from the signal to the breaking glass. */
const grade = (s: number): string => (s < 0.75 ? 'Inhuman' : s < 0.92 ? 'Lightning' : s < 1.15 ? 'Quick' : s < 1.5 ? 'Steady' : s < 2.2 ? 'Slow' : 'Asleep');

export class QuickdrawScene extends RangeScene<QuickdrawScore> {
  readonly game: Drill;
  private glass = bottle(0);
  private readonly post = postOnly();

  constructor(o: ChallengeOptions<QuickdrawScore>, c: Cast, seed = freshSeed()) {
    super(o, c, { mode: 'quickdraw', rounds: 1, cylinder: 1 });
    this.game = new Drill(seed, o.player.stats, { sensitivity: 1.35 * o.settings.sensitivity, assist: o.settings.assist, trigger: o.settings.trigger });
    this.behind.addChild(this.post);
    this.game.events.onAny((e) => this.hear(e));
    this.dress();
    this.frame(true);
    challengeHud.set({ hint: 'Hold the iron' });
    this.update(0);
  }
  protected get hand() { return this.game.hand; }
  protected get ready(): number { const { game } = this; return game.gun === 'aiming' && game.phase === 'draw' ? 1 : game.gun === 'drawing' ? game.drawT * 0.6 : 0; }
  protected get hot(): boolean { return this.game.over; }
  protected get middle(): number { return this.game.bottle.x; }
  protected iron(): { mode: GripMode; nerve: number; shaking: boolean } {
    const { gun, phase, gripping, nerve, shaking } = this.game;
    const missed = phase === 'shown' && this.game.times.at(-1) === null;
    return { mode: missed ? 'fumble' : phase === 'shown' || phase === 'over' ? 'spent' : gun === 'drawing' || gun === 'aiming' ? 'up' : phase === 'draw' ? 'go' : gripping ? 'held' : 'idle', nerve, shaking };
  }
  protected press(): void { this.game.press(); challengeHud.set({ hint: null }); if (this.game.gun === 'hover') audio.play('grip', { volume: 0.5 }); }
  protected steer(dx: number, dy: number): void { this.game.move(dx, dy); }
  protected lift(): void { this.game.release(); }
  protected trigger(): void { this.game.fire(); }
  protected lost(): void { if (this.paused) this.game.restart(); else this.game.cancel(); }

  private dress(): void {
    const { bottle: b, n } = this.game;
    this.targets.removeChildren().forEach((c) => c.destroy());
    this.glass = bottle(n);
    this.targets.addChild(this.glass);
    this.glass.position.set(b.x, b.y);
    this.post.position.set(b.x, b.y);
    challengeHud.set({ title: `Draw ${n + 1} of ${DRAWS}` });
  }
  private hear(e: DrillEvent): void {
    switch (e.type) {
      case 'set': this.env.settle(); this.dress(); audio.play('ui.pin', { volume: 0.5 }); break;
      case 'nerve': audio.play(e.state === 'steady' ? 'nerve-steady' : 'nerve-shake'); break;
      case 'fake': audio.play((['wind-gust', 'horse', 'coyote', 'step'] as const)[e.n % 4]!, { pan: 0.6 }); this.camera.shake(0.12); break;
      case 'signal': this.env.signal(); this.say('draw', 'Draw!', SIGNALS[ENVIRONMENTS[PLACE.env].signal]); audio.play(`signal.${ENVIRONMENTS[PLACE.env].signal}`); this.camera.shake(0.25); this.buzz(30); break;
      case 'draw': challengeHud.set({ call: null }); audio.play('draw', { pan: -0.35 }); break;
      case 'level': audio.play(`cock.${this.weapon.voice}`, { pan: -0.35 }); break;
      case 'shot': {
        this.bang(e.to);
        if (!e.hit) { this.stray(e.to); break; }
        const { x, y } = this.game.bottle;
        this.fx.debris(e.to, 'glass'); this.fx.debris({ x, y: y - 12 }, 'glass'); this.fx.debris({ x, y: y - 24 }, 'glass');
        audio.play('bottle-break', { pan: 0.35 });
        const left = stump(this.game.n); left.position.set(x, y);
        this.glass.visible = false;
        this.targets.addChild(left);
        break;
      }
      case 'time': {
        const ms = e.seconds === null ? null : Math.round(e.seconds * 1000);
        challengeHud.set({ times: [...challengeHud.get().times, ms] });
        if (ms === null) { this.say('foul', 'Too soon', 'That one does not count'); audio.play('foul'); this.buzz([20, 40, 20]); } else this.say('grade', `${ms} ms`, grade(e.seconds as number));
        break;
      }
      case 'over': this.end(e.score); break;
    }
  }
  protected play(dt: number): void {
    const { game, intent } = this;
    game.advance(dt);
    this.tension = game.phase === 'wait' ? game.tension : 0;
    audio.setTension(this.paused ? 0 : this.tension);
    intent.stance = game.gun === 'waiting' ? 'idle' : game.gun === 'hover' ? 'hover' : game.gun === 'drawing' ? 'draw' : game.gun === 'aiming' ? 'aim' : game.phase === 'shown' && game.phaseT > 0.6 ? 'holster' : 'fired';
    intent.drawT = game.drawT;
    intent.nerve = game.nerve;
    intent.shake = game.shaking && game.gun === 'hover' ? 1 - game.nerve : 0;
    if (intent.stance === 'idle') intent.aimAt = null; else if (game.gun === 'fired') intent.aimAt = { x: game.hand.aim.x - SHOOTER, y: game.hand.aim.y };
  }
}
