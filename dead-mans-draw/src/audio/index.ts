// CONTRACT: the game's ears. Placeholder: silent until the audio engineer replaces the insides. Keep every name and signature.
import type { Settings } from '../types/profile';
import type { AmbienceId, Cue, MusicId } from './cues';

export interface PlayOptions { volume?: number; /** -1 left, 1 right. */ pan?: number; rate?: number; /** Seconds. */ delay?: number }
export interface AudioApi {
  /** Must be called from a tap. Safe to call on every tap. */
  unlock(): void;
  /** Decodes what is needed first. Resolves quickly even when offline or blocked. */
  prepare(): Promise<void>;
  play(cue: Cue, options?: PlayOptions): void;
  ambience(id: AmbienceId | null, fade?: number): void;
  music(id: MusicId | null, fade?: number): void;
  /** 0-1: the last moments before the signal. Ambience thins out, the heart comes in. */
  setTension(v: number): void;
  /** 1 is normal. Slow motion lowers and muffles everything. */
  setTimeScale(v: number): void;
  apply(settings: Pick<Settings, 'master' | 'music' | 'effects' | 'ambience' | 'mute' | 'ignoreSilent'>): void;
  suspend(): void;
  resume(): void;
}
const nothing = () => {};
export const audio: AudioApi = { unlock: nothing, prepare: async () => {}, play: nothing, ambience: nothing, music: nothing, setTension: nothing, setTimeScale: nothing, apply: nothing, suspend: nothing, resume: nothing };
export type { AmbienceId, Cue, MusicId } from './cues';
