/** Which sound belongs to which moment of a duel. Owner: audio. */
import { ears as audio, placeNow } from '../audio';
import type { Cue } from '../audio/cues';
import type { DuelSim } from '../combat';
import { Rng } from '../core/rng';
import type { Side } from '../types/common';
import type { WeaponDef } from '../types/weapons';

/** What a wild shot finds in each place, when it does not find the ground. */
const BEHIND: Record<ReturnType<typeof placeNow>, Cue[]> = {
  town: ['hit.wood', 'hit.wood', 'ricochet'], saloon: ['hit.glass', 'hit.wood'], desert: ['ricochet', 'ricochet', 'hit.dirt'], forest: ['hit.wood'], ghost: ['hit.wood', 'ricochet'],
  railroad: ['hit.metal', 'ricochet'], ranch: ['hit.wood', 'hit.metal'], mine: ['ricochet', 'hit.metal', 'hit.wood'], grave: ['ricochet', 'hit.wood'], night: ['hit.dirt'],
};

export function wireSound(sim: DuelSim, weapons: { player: WeaponDef; enemy: WeaponDef }): () => void {
  const chance = new Rng(sim.cfg.seed).fork('sound');
  const side = (who: Side) => (who === 'player' ? { pan: -0.4 } : { pan: 0.45, far: 0.25 });
  const body = (who: Side) => sim.cfg[who].body;
  const boots = (): Cue => (placeNow() === 'saloon' ? 'step.boards' : 'step');
  const step = (who: Side, volume: number, delay = 0) => {
    audio.play(boots(), { ...side(who), volume, delay });
    if (chance.chance(0.45)) audio.play('spur', { ...side(who), volume: volume * 0.8, delay: delay + 0.03 });
  };
  /** Nobody stands perfectly still. But nobody moves when the bell is about to ring. */
  let idle: ReturnType<typeof setTimeout> | null = null;
  const fidget = () => {
    idle = setTimeout(() => {
      if (sim.phase === 'standoff' && sim.tension === 0) audio.play(chance.pick(['cloth', 'cloth', 'spur', 'breath'] as const), { ...side(chance.chance(0.6) ? 'enemy' : 'player'), volume: chance.range(0.4, 0.9) });
      fidget();
    }, chance.range(1100, 2600));
  };
  fidget();
  /** The rope takes up its slack, the train draws breath. When exactly is nobody's business: it must not become the signal. */
  let eve = 2;
  let strained = false;
  audio.onTension = (v) => {
    if (v === 0) { strained = false; return; }
    if (!strained) { strained = true; eve = chance.range(0.1, 0.6); audio.play('tension'); }
    if (v >= eve) { eve = 2; audio.play(`eve.${sim.cfg.signal}`, { volume: chance.range(0.5, 1), rate: chance.range(0.9, 1.1) }); }
  };

  const off = sim.events.onAny((e) => {
    switch (e.type) {
      case 'exchange':
        // They find their feet.
        step('enemy', 0.9, chance.range(0.12, 0.3));
        step('player', 0.7, chance.range(0.3, 0.55));
        if (e.n === 1) step('enemy', 0.7, chance.range(0.6, 0.8));
        audio.play('cloth', { ...side('enemy'), delay: 0.4 });
        break;
      case 'signal':
        audio.hush('tension');
        audio.play(e.dirty ? 'signal.dirty' : `signal.${sim.cfg.signal}`);
        break;
      case 'foul': audio.play('foul', { pan: -0.3 }); break;
      case 'nerve': audio.play(e.state === 'steady' ? 'nerve-steady' : 'nerve-shake', { pan: -0.2 }); break;
      case 'grip': audio.play('grip', { ...side('player'), volume: e.on ? 0.8 : 0.35 }); break;
      case 'fake':
        if (e.kind === 'step') step('enemy', 1.2);
        else if (e.kind === 'shout') audio.play('laugh', { ...side('enemy'), rate: body('enemy') === 'female' ? 1.45 : 1 });
        else if (e.kind === 'reach') { audio.play('grip', { ...side('enemy'), volume: 1.2 }); audio.play('draw', { ...side('enemy'), volume: 0.35, rate: 1.2 }); }
        // A liar's bell is thinner than the real one, and it comes from his side.
        else if (e.kind === 'signal') { if (sim.cfg.signal === 'anvil') audio.play('triangle', { pan: 0.6 }); else audio.play(`signal.${sim.cfg.signal}`, { volume: 0.3, rate: 1.12, pan: 0.65, far: 0.8 }); }
        else audio.play('cloth', { ...side('enemy'), volume: 1.6, rate: 1.2 });
        break;
      case 'draw': audio.play('draw', { ...side(e.by), volume: e.by === 'player' ? 1 : 1.25 }); break;
      case 'level': audio.play(`cock.${weapons[e.by].voice}`, { ...side(e.by), volume: e.by === 'player' ? 1 : 1.2 }); break;
      case 'click': audio.play('click', side(e.by)); break;
      case 'shot': audio.play(`shot.${weapons[e.by].voice}`, { pan: e.by === 'player' ? -0.25 : 0.35, far: e.by === 'player' ? 0 : 0.12 }); break;
      case 'impact': {
        const { hit } = e;
        const at = side(hit.victim);
        if (hit.zone === 'miss') {
          // Past you, from his side to yours; and then whatever stood behind you.
          if (hit.by === 'enemy') { audio.play('whizz', { pan: 0.6, panTo: -0.9, volume: 1.15 }); audio.play(chance.pick(BEHIND[placeNow()]), { pan: -0.75, volume: 0.7, delay: chance.range(0.06, 0.12) }); if (chance.chance(0.5)) audio.play('breath', { pan: -0.15, volume: 1, delay: 0.3 }); }
          else audio.play(hit.at.y > -14 ? 'hit.dirt' : chance.pick(BEHIND[placeNow()]), { pan: 0.6, far: 0.2 });
          break;
        }
        if (hit.armored) { audio.play('hit.armor', at); audio.play(`grunt.${body(hit.victim)}`, { ...at, volume: 0.7, delay: 0.05 }); break; }
        if (hit.zone === 'hat') { audio.play('hit.hat', at); break; }
        if (hit.zone === 'gun') { audio.play('hit.gun', at); break; }
        audio.play(hit.zone === 'head' ? 'hit.head' : 'hit.flesh', at);
        if (hit.zone === 'gunArm' || hit.zone === 'offArm' || hit.zone === 'leg') audio.play('hit.bone', { ...at, volume: 0.6, delay: 0.004 });
        if (hit.lethal) {
          if (hit.zone !== 'head') audio.play(`death.${body(hit.victim)}`, { ...at, delay: 0.09 });
          // The red page. Only when the hour has slowed down for it.
          if (hit.by === 'player' && hit.quality > 0.62 && audio.timeScale() < 0.35) audio.play('panel');
        } else audio.play(`grunt.${body(hit.victim)}`, { ...at, delay: 0.06 });
        if (hit.victim === 'player') { audio.play('after-ring', { delay: 0.05 }); audio.play('heartbeat', { delay: 0.35 }); audio.play('heartbeat', { delay: 1.05, volume: 0.7 }); }
        break;
      }
      // Thrown up and thrown down again: the time a fall takes in src/fx, until effects report the landing themselves.
      case 'hat-off': audio.play('hat-land', { ...side(e.who), pan: Math.sign(e.vel.x) * 0.75, delay: 1.95 }); break;
      case 'gun-lost': if (e.why !== 'stomach') audio.play('gun-drop', { ...side(e.who), delay: 0.88 }); break;
      case 'doubled': audio.play('breath', { ...side(e.who), volume: 1.3, rate: 0.85, delay: 0.5 }); break;
      case 'rise': audio.play('cloth', { ...side(e.who), volume: 1.4 }); step(e.who, 0.8, 0.3); break;
      case 'hands-switched': audio.play('grip', side(e.who)); audio.play('cloth', { ...side(e.who), volume: 1.2, delay: 0.1 }); break;
      // What meets the ground is heard when the picture shows it, however slowly time runs.
      case 'contact': {
        const volume = 0.3 + 0.7 * e.power;
        if (e.what === 'body') audio.play('body-fall', { ...side(e.who), volume });
        else if (e.what === 'knee') audio.play('knee', { ...side(e.who), volume });
        else if (e.what === 'foot') step(e.who, volume);
        else audio.play('thud', { ...side(e.who), volume, rate: e.what === 'head' ? 0.9 : 1.15 });
        break;
      }
      case 'exchange-over': for (const who of ['player', 'enemy'] as const) if (!sim[who].down && sim[who].state !== 'lost') audio.play('holster', { ...side(who), delay: who === 'player' ? 0.62 : 0.75 }); break;
      case 'over': if (e.result.outcome === 'win' && e.result.quality > 0.6) audio.play('gun-spin', { ...side('player'), delay: 0.25 }); break;
    }
  });
  return () => { off(); if (idle) clearTimeout(idle); audio.onTension = null; audio.hush('tension'); };
}
