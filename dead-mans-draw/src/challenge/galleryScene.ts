/** The Shooting Gallery on the stage. The gun stays up: slide the thumb to aim, let go to fire, tap the iron to reload. */
import { Container, Graphics, Sprite } from 'pixi.js';
import { audio } from '../audio';
import { freshSeed } from '../core/rng';
import type { GripMode } from '../duel/sights';
import type { GalleryScore } from '../types/modes';
import { BAR, CYLINDER, Gallery, RAIL, SECONDS, SHOOTER, type GalleryEvent, type Target } from './gallery';
import { challengeHud } from './hud';
import type { ChallengeOptions } from './index';
import { RangeScene, type Cast } from './scene';
import { board, bottle, can, card, cardBack, CHALK, chalk, fence, gallows, hole, pan, stump } from './targets';

interface Shown { t: Target; root: Container; face: Sprite; back?: Sprite; ring?: Sprite; fall: number }

export class GalleryScene extends RangeScene<GalleryScore> {
  readonly game: Gallery;
  private shown: Shown[] = [];
  private readonly rail = fence();
  private readonly bar = gallows();
  private readonly ropes = new Graphics();
  private told = 0;

  constructor(o: ChallengeOptions<GalleryScore>, c: Cast, seed = freshSeed()) {
    super(o, c, { mode: 'accuracy', seconds: SECONDS, rounds: CYLINDER, cylinder: CYLINDER });
    this.game = new Gallery(seed, o.player.stats, { sensitivity: 1.35 * o.settings.sensitivity, assist: o.settings.assist });
    this.rail.y = RAIL; this.bar.y = BAR;
    this.behind.addChild(this.bar, this.ropes, this.rail);
    this.game.events.onAny((e) => this.hear(e));
    this.follow = false;
    this.intent.stance = 'aim';
    this.stand('Bottles at twelve paces');
    this.frame(true);
    challengeHud.set({ hint: o.settings.trigger === 'button' ? 'Slide to aim, tap to fire' : 'Slide to aim, let go to fire' });
    this.update(0);
  }
  protected get hand() { return this.game.hand; }
  protected get ready(): number { return this.game.score || this.game.reloading > 0 ? 0 : 1; }
  protected get hot(): boolean { return this.game.under() !== null; }
  protected get middle(): number { return this.game.stand; }
  protected iron(): { mode: GripMode; nerve: number; shaking: boolean } { const { game } = this; const share = game.rounds / CYLINDER; return game.reloading > 0 ? { mode: 'held', nerve: Math.min(0.98, share), shaking: false } : { mode: this.thumb ? 'up' : 'idle', nerve: 0, shaking: false }; }
  protected press(): void { /* the gun is up already */ }
  protected steer(dx: number, dy: number): void { this.game.steer(dx, dy); }
  protected lift(tap: boolean, iron: boolean): void {
    if (tap && iron) { this.game.reload(); return; }
    if (this.o.settings.trigger === 'release' || tap) this.trigger();
  }
  protected trigger(): void { if (!this.paused) { this.game.hand.takeBack(); this.game.fire(); } }
  protected lost(): void { /* a touch that was taken away is not a shot, and nothing else hangs on it */ }

  /** Everything of the last stand goes, everything of the next comes up. */
  private stand(title: string): void {
    const { game } = this;
    for (const s of this.shown) s.root.destroy({ children: true });
    this.targets.removeChildren();
    this.shown = game.targets.map((t) => {
      const root = new Container();
      const face = t.kind === 'bottle' ? bottle(t.look) : t.kind === 'can' ? can(t.look) : t.kind === 'card' ? card(t.look) : t.kind === 'pan' ? pan() : board(t.look);
      root.addChild(face);
      const s: Shown = { t, root, face, fall: 0 };
      if (t.kind === 'card') { s.back = cardBack(); root.addChild(s.back); }
      if (t.ask) { const [x, y] = CHALK[t.ask]; s.ring = chalk(t.ask); s.ring.position.set(x, y); root.addChild(s.ring); }
      if (t.kind === 'board') this.targets.addChildAt(root, 0); else this.targets.addChild(root);
      return s;
    });
    const has = (...k: Target['kind'][]) => game.targets.some((t) => k.includes(t.kind));
    this.rail.visible = has('bottle', 'can'); this.bar.visible = has('pan');
    this.rail.x = this.bar.x = game.stand;
    const row = game.targets.filter((t) => t.kind === 'pan').map((t) => t.px);
    if (row.length) this.bar.x = (Math.min(...row) + Math.max(...row)) / 2;
    challengeHud.set({ title });
  }
  private hear(e: GalleryEvent): void {
    const { fx, game } = this;
    switch (e.type) {
      case 'wave': this.stand(e.title); this.say('info', e.title); audio.play('ui.page', { volume: 0.5 }); break;
      case 'shot': this.bang(e.to); if (!e.target) this.stray(e.to); if (++this.told === 1) challengeHud.set({ hint: 'Tap the iron to reload' }); else if (this.told === 4) challengeHud.set({ hint: null }); break;
      case 'hit': {
        const { target: t, at } = e;
        const angle = Math.atan2(at.y + 150, at.x - SHOOTER);
        if (t.kind === 'bottle') { fx.debris(at, 'glass'); fx.debris({ x: t.x, y: t.y - 12 }, 'glass'); audio.play('bottle-break', { pan: 0.35, rate: 0.94 + t.look * 0.06 }); const left = stump(t.look); left.position.set(t.x, t.y); this.targets.addChildAt(left, 0); }
        else if (t.kind === 'can') { fx.sparks(at, angle); audio.play('can-hit', { pan: 0.35, rate: 0.9 + Math.min(5, t.hits) * 0.08 }); }
        else if (t.kind === 'pan') { fx.sparks(at, angle); audio.play('target-ding', { pan: 0.35, rate: 0.8 + t.hits * 0.12 }); }
        else if (t.kind === 'card') { fx.debris(at, 'wood'); audio.play('trick.card', { pan: 0.35 }); }
        else { fx.debris(at, 'wood'); this.mark(t, at); audio.play('hit.wood', { pan: 0.35 }); audio.play('target-ding', { pan: 0.35, delay: 0.08 }); }
        this.float(`+${e.points}`, { x: at.x, y: at.y - 8 });
        if (e.combo === 10 || e.combo === 20 || e.combo === 30) this.say('grade', `${e.combo} in a row`);
        challengeHud.set({ points: game.points, combo: e.combo });
        break;
      }
      case 'wrong': fx.debris(e.at, 'wood'); this.mark(e.target, e.at); audio.play('ui.deny'); this.float(e.points ? String(e.points).replace('-', '−') : 'Wrong part', e.at, false); challengeHud.set({ points: game.points, combo: 0 }); break;
      case 'click': audio.play('click'); break;
      case 'reload': audio.play('cylinder-spin'); this.intent.stance = 'hover'; challengeHud.set({ reloading: true }); break;
      case 'round': audio.play('reload-round', { rate: 0.94 + e.n * 0.02 }); challengeHud.set({ rounds: e.n }); break;
      case 'reloaded': audio.play('cylinder-close'); this.intent.stance = 'aim'; challengeHud.set({ reloading: false, rounds: CYLINDER }); break;
      case 'over': audio.play('signal.bell'); this.env.signal('bell'); this.say('info', 'Time', `${e.score.hits} of ${e.score.shots}`); challengeHud.set({ hint: null, seconds: 0 }); this.end(e.score); break;
    }
    if (e.type === 'shot') challengeHud.set({ rounds: game.rounds, combo: game.combo });
  }
  private mark(t: Target, at: { x: number; y: number }): void { const s = this.shown.find((q) => q.t === t); if (!s) return; const h = hole(); h.position.set(at.x - t.x, at.y - t.y); h.rotation = at.x; s.root.addChild(h); }

  protected play(dt: number): void {
    const { game } = this;
    const before = Math.ceil(game.left);
    game.advance(dt);
    const now = Math.ceil(game.left);
    if (now !== before) { challengeHud.set({ seconds: now }); if (now <= 10 && now > 0) audio.play('tick', { volume: 0.7 }); }
    if (this.told >= 4) challengeHud.set({ hint: game.asking ? 'Only what is ringed in chalk counts' : null });
    this.ropes.clear();
    for (const s of this.shown) {
      const { t, root } = s;
      const up = Math.min(1, Math.max(0, -t.wait / 0.16));
      if (t.kind === 'board') {
        // On a hinge: swings up, and goes down on its back.
        s.fall = t.gone ? Math.min(1, s.fall + dt * 3.2) : 0;
        root.visible = up > 0 && s.fall < 1;
        root.position.set(t.x, t.y);
        root.scale.set(1, Math.max(0.02, up * (1 - s.fall * s.fall)));
        if (s.ring) s.ring.alpha = 0.75 + Math.sin(game.left * 9) * 0.25;
        continue;
      }
      if (t.kind === 'pan' && t.gone) { s.fall += dt; root.visible = s.fall < 0.7; root.y += 700 * s.fall * dt; root.rotation += dt * 6; continue; }
      root.visible = up > 0 && !(t.gone && t.kind !== 'can');
      root.position.set(t.x, t.y);
      if (t.kind === 'card') { const flip = Math.cos(t.turn * 1.7); s.face.visible = flip >= 0; s.back!.visible = flip < 0; root.scale.set(Math.max(0.16, Math.abs(flip)), 1); root.rotation = t.turn * 0.35; }
      else if (t.kind === 'pan') { root.rotation = -t.a; root.scale.set(up); this.ropes.moveTo(t.px, BAR).lineTo(t.x + Math.sin(t.a) * -44, t.y - Math.cos(t.a) * 44).stroke({ width: 3.4, color: 0x1a1216 }).moveTo(t.px, BAR).lineTo(t.x + Math.sin(t.a) * -44, t.y - Math.cos(t.a) * 44).stroke({ width: 1.7, color: 0xb99a66 }); }
      else { root.rotation = t.turn; root.scale.set(1, up); }
    }
  }
}
