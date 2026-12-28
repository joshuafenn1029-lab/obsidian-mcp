import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import type { Pattern, Pulse } from './cues';

const { ImpactFeedbackStyle: Style } = Haptics;

const PULSES: Record<Pulse, () => Promise<void>> = {
  tick: () => Haptics.selectionAsync(),
  soft: () => Haptics.impactAsync(Style.Soft),
  light: () => Haptics.impactAsync(Style.Light),
  medium: () => Haptics.impactAsync(Style.Medium),
  heavy: () => Haptics.impactAsync(Style.Heavy),
  rigid: () => Haptics.impactAsync(Style.Rigid),
};

/** Browsers refuse to vibrate before the first tap, and say so in the console. */
const allowed = () => Platform.OS !== 'web' || (typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive === true);
const beat = (pulse: Pulse) => void PULSES[pulse]().catch(() => {});

let waiting: ReturnType<typeof setTimeout>[] = [];

/** Plays a pattern. Whatever is left of the one before it is dropped: two rhythms at once feel like a fault. */
export function feel(pattern: Pattern): void {
  waiting.forEach(clearTimeout);
  waiting = [];
  if (!allowed()) return;
  for (const [at, pulse] of pattern) {
    if (at === 0) beat(pulse);
    else waiting.push(setTimeout(() => beat(pulse), at));
  }
}
