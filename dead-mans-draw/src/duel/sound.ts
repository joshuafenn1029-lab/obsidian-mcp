/** Which sound belongs to which moment of a duel. Owner: audio. */
import { audio } from '../audio';
import type { DuelSim } from '../combat';
import type { WeaponDef } from '../types/weapons';

export function wireSound(sim: DuelSim, weapons: { player: WeaponDef; enemy: WeaponDef }): () => void {
  const pan = (side: 'player' | 'enemy') => ({ pan: side === 'player' ? -0.45 : 0.45 });
  return sim.events.onAny((e) => {
    switch (e.type) {
      case 'signal': audio.play(e.dirty ? 'signal.dirty' : `signal.${sim.cfg.signal}`); break;
      case 'foul': audio.play('foul'); break;
      case 'nerve': audio.play(e.state === 'steady' ? 'nerve-steady' : 'nerve-shake'); break;
      case 'grip': if (e.on) audio.play('grip', { volume: 0.5 }); break;
      case 'draw': audio.play('draw', pan(e.by)); break;
      case 'level': audio.play(`cock.${weapons[e.by].voice}`, pan(e.by)); break;
      case 'click': audio.play('click', pan(e.by)); break;
      case 'shot': audio.play(`shot.${weapons[e.by].voice}`, pan(e.by)); break;
      case 'impact': {
        const { hit } = e;
        if (hit.zone === 'miss') audio.play(hit.by === 'enemy' ? 'whizz' : 'ricochet', pan(hit.victim));
        else audio.play(hit.armored ? 'hit.armor' : hit.zone === 'head' ? 'hit.head' : hit.zone === 'hat' ? 'hit.hat' : hit.zone === 'gun' ? 'hit.gun' : 'hit.flesh', pan(hit.victim));
        break;
      }
      case 'kneel': audio.play('knee', pan(e.who)); break;
      case 'gun-lost': audio.play('gun-drop', { ...pan(e.who), delay: 0.25 }); break;
      case 'down': audio.play('body-fall', { ...pan(e.who), delay: 0.45 }); break;
    }
  });
}
