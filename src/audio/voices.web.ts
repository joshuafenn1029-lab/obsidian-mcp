/**
 * Playing sounds in a browser. Browsers stay silent until the first tap or key press, so sounds are fetched and
 * decoded beforehand and the output is opened by that first gesture. One output plays everything, which also means
 * one gesture is enough for all of them.
 */
import { Asset } from 'expo-asset';
import { sourceOf, type SoundName } from './sounds';

const decoded = new Map<SoundName, Promise<AudioBuffer | null>>();
let output: AudioContext | null = null;

function decode(name: SoundName): Promise<AudioBuffer | null> {
  let sound = decoded.get(name);
  if (!sound) {
    sound = (async () => {
      const file = await fetch(Asset.fromModule(sourceOf(name)).uri);
      // An offline context can decode without anybody having touched the page yet.
      return new OfflineAudioContext(1, 1, 44100).decodeAudioData(await file.arrayBuffer());
    })().catch(() => {
      decoded.delete(name);
      return null;
    });
    decoded.set(name, sound);
  }
  return sound;
}

const touched = () => navigator.userActivation?.hasBeenActive ?? output !== null;

function open(): AudioContext | null {
  if (!output && 'AudioContext' in window) output = new AudioContext({ latencyHint: 'interactive' });
  // Also after a phone call or a locked screen, which leave it suspended.
  if (output && output.state !== 'running') void output.resume().catch(() => {});
  return output;
}

if (typeof window !== 'undefined' && 'addEventListener' in window) {
  const gestures = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const;
  const wake = () => {
    if (open()?.state === 'running') gestures.forEach((gesture) => window.removeEventListener(gesture, wake, true));
  };
  gestures.forEach((gesture) => window.addEventListener(gesture, wake, { capture: true, passive: true }));
}

export function play(name: SoundName): void {
  if (typeof window === 'undefined' || !touched()) return;
  const asked = performance.now();
  void decode(name).then((sound) => {
    const speaker = open();
    // A sound that needed half a second to arrive is no longer about anything.
    if (!sound || !speaker || performance.now() - asked > 500) return;
    const voice = speaker.createBufferSource();
    voice.buffer = sound;
    voice.connect(speaker.destination);
    voice.start();
  }).catch(() => {});
}

export async function prepare(names: readonly SoundName[]): Promise<void> {
  if (typeof window === 'undefined' || !('OfflineAudioContext' in window)) return;
  await Promise.all(names.map(decode));
}
