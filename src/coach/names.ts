import type { Speaker } from '../types/lesson';

export const SPEAKER_NAMES: Record<Exclude<Speaker, 'boss'>, string> = {
  coach: 'Sir Pawnsalot',
  arbiter: 'The Arbiter',
  hobble: 'Dame Hobble',
  swindle: 'Swindle',
  nona: 'Nona',
};
