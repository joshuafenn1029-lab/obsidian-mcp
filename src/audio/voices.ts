/**
 * Playing sounds on a phone. Every sound keeps a few players of its own, rewound and waiting, so it can start
 * at once and overlap itself. Browsers use voices.web.ts instead.
 */
import type { AudioPlayer } from 'expo-audio';
import { sourceOf, type SoundName } from './sounds';

interface Voice {
  name: SoundName;
  player: AudioPlayer;
  /** When it last started, or null when it is rewound and ready. */
  since: number | null;
}

/** The same sound at most this many times at once. */
const LAYERS = 3;
/** Android gives an app a limited number of audio tracks, and every player holds one. */
const LIMIT = 22;

type AudioLibrary = typeof import('expo-audio');
let library: AudioLibrary | null | undefined;

/** Loaded on first use, inside a try: without its native half this module throws as soon as it is imported. */
function audio(): AudioLibrary | null {
  if (library !== undefined) return library;
  try {
    library = require('expo-audio') as AudioLibrary;
    // Quiet when the phone is on silent, and never the reason somebody's music stops.
    void library.setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', allowsRecording: false, shouldPlayInBackground: false, shouldRouteThroughEarpiece: false }).catch(() => {});
  } catch {
    library = null;
  }
  return library;
}

const voices: Voice[] = [];

function dismiss(voice: Voice) {
  const at = voices.indexOf(voice);
  if (at < 0) return;
  voices.splice(at, 1);
  voice.player.remove();
}

/** Back to the start, silent, ready for next time. Pausing first matters: Android would play on after the jump. */
function rewind(voice: Voice) {
  voice.player.pause();
  void voice.player.seekTo(0, 0, 0).then(() => { voice.since = null; }).catch(() => dismiss(voice));
}

function hire(name: SoundName): Voice | null {
  const lib = audio();
  if (!lib) return null;
  if (voices.length >= LIMIT) dismiss(voices.find((voice) => voice.since === null) ?? voices[0]!);
  const player = lib.createAudioPlayer(sourceOf(name), { updateInterval: 10_000, keepAudioSessionActive: true, allowsExternalPlayback: false });
  const voice: Voice = { name, player, since: null };
  player.addListener('playbackStatusUpdate', (status) => {
    if (status.didJustFinish) rewind(voice);
  });
  voices.push(voice);
  return voice;
}

/** Said it was playing, but is not: the phone was on silent, or something interrupted it. */
const stalled = (voice: Voice, now: number) => voice.since !== null && now - voice.since > 400 && !voice.player.playing;

export function play(name: SoundName): void {
  const now = performance.now();
  const mine = voices.filter((voice) => voice.name === name);
  const waiting = mine.find((voice) => voice.since === null) ?? (mine.length < LAYERS && !mine.some((voice) => stalled(voice, now)) ? hire(name) : null);
  const voice = waiting ?? mine.find((other) => stalled(other, now)) ?? mine[0];
  if (!voice) return;
  voice.since = now;
  // To the back of the line, so whoever is let go at the limit is the one heard longest ago.
  voices.push(...voices.splice(voices.indexOf(voice), 1));
  if (waiting) voice.player.play();
  else void voice.player.seekTo(0, 0, 0).then(() => voice.player.play()).catch(() => dismiss(voice));
}

/** Gets players ready one at a time, leaving room for the first screen to draw. */
export async function prepare(names: readonly SoundName[]): Promise<void> {
  for (const name of names) {
    if (!voices.some((voice) => voice.name === name) && !hire(name)) return;
    await new Promise((resolve) => setTimeout(resolve, 24));
  }
}
