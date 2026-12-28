import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useCalm } from '../progression';
import { Txt, color, radius, space } from '../theme';
import type { BossLook, Mood, Speaker } from '../types/lesson';
import { SKINS } from './art/boss/skins';
import { SPEAKER_NAMES } from './names';
import { Portrait } from './portrait';

export interface SpeechProps {
  text: string;
  /** Shown above the text. Defaults to the speaker's name. */
  name?: string;
  /** Default 'coach'. */
  who?: Speaker;
  /** Default 'happy'. */
  mood?: Mood;
  look?: BossLook;
  /** Portrait beside the bubble. Default true. */
  portrait?: boolean;
  /** Letters appear one by one. A tap finishes them. Default true. */
  typed?: boolean;
  onDone?: () => void;
  /** Height of the portrait. Default 84. */
  size?: number;
}

const NAME_TINTS: Record<Exclude<Speaker, 'boss'>, string> = {
  coach: color.waxBright, arbiter: color.lanternGlow, hobble: color.verdigrisBright, swindle: color.moon, nona: color.moon,
};

/** Milliseconds a letter waits after the one before it. Timing is half of a joke. */
const pause = (letter: string) => (/[.!?]/.test(letter) ? 240 : /[,;:]/.test(letter) ? 110 : 21);
/** Two quick letters per tick halves the renders and still reads as one by one. */
const TICK = 42;

/** True while a phone's screen reader is on. Browsers cannot tell, but they are given the whole text anyway. */
function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let mounted = true;
    void AccessibilityInfo.isScreenReaderEnabled().then((value) => { if (mounted) setOn(value); }).catch(() => {});
    const watcher = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => { mounted = false; watcher.remove(); };
  }, []);
  return on;
}

/** How much of `text` has been said, and a way to say the rest at once. */
function useTyping(text: string, typed: boolean, onDone?: () => void): [shown: number, finish: () => void] {
  const [progress, setProgress] = useState({ text, shown: 0 });
  const shown = !typed ? text.length : progress.text === text ? progress.shown : 0;
  const whole = shown >= text.length;

  // Counts the letters that are due rather than waiting for each one, so a slow frame is caught up, not added on.
  useEffect(() => {
    if (!typed) return undefined;
    let due = 0;
    const times = Array.from(text, (_, i) => (due += i ? pause(text[i - 1]!) : 0));
    const start = performance.now();
    const clock = setInterval(() => {
      const late = times.findIndex((at) => at > performance.now() - start);
      const next = late < 0 ? text.length : late;
      if (late < 0) clearInterval(clock);
      setProgress((now) => (now.text === text && now.shown >= next ? now : { text, shown: next }));
    }, TICK);
    return () => clearInterval(clock);
  }, [text, typed]);

  const told = useRef<string | null>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!whole || told.current === text) return;
    told.current = text;
    done.current?.();
  }, [whole, text]);

  return [shown, () => setProgress({ text, shown: text.length })];
}

export function Speech({ text, name, who = 'coach', mood = 'happy', look, portrait = true, typed = true, onDone, size = 84 }: SpeechProps) {
  const calm = useCalm();
  const reader = useScreenReader();
  const [shown, finish] = useTyping(text, typed && !calm && !reader, onDone);
  const speaking = shown < text.length;
  const boss = who === 'boss';
  const title = name ?? (boss ? undefined : SPEAKER_NAMES[who]);
  const tint = boss ? SKINS[look?.skin ?? 'stone'].rim : NAME_TINTS[who];

  return (
    // The tap target is not the thing that is read out: a finished line would otherwise be announced as "dimmed".
    <Pressable onPress={finish} disabled={!speaking} accessible={false} focusable={false} style={styles.all}>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={title ? `${title}: ${text}` : text}
        accessibilityLiveRegion="polite"
        style={[styles.row, boss && styles.mirrored]}
      >
        {portrait && <Portrait who={who} mood={mood} size={size} talking={speaking} look={look} />}
        <View style={styles.bubble}>
          {portrait && <Tail right={boss} />}
          {title !== undefined && <Txt variant="name" tint={tint} accessibilityRole="none">{title}</Txt>}
          <Txt variant="body">
            {text.slice(0, shown)}
            {speaking && <Txt variant="body" style={styles.unsaid}>{text.slice(shown)}</Txt>}
          </Txt>
        </View>
      </View>
    </Pressable>
  );
}

/** Drawn over the bubble's edge so the hairline runs round the point without a seam. */
function Tail({ right }: { right: boolean }) {
  return (
    <Svg width={14} height={22} viewBox="0 0 14 22" style={[styles.tail, right ? styles.tailRight : styles.tailLeft]}>
      <Path d="M14 0C12 8 8 14 1 18C6 19 11 19 14 18Z" fill={color.soot} />
      <Path d="M13 0C12 8 8 14 1 18C6 19 10 19 13 18.5" stroke={color.hairline} strokeWidth={1} fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  all: { width: '100%' },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.m },
  mirrored: { flexDirection: 'row-reverse' },
  bubble: {
    flex: 1, marginBottom: space.xs, paddingHorizontal: space.m + 2, paddingTop: space.s, paddingBottom: space.m,
    backgroundColor: color.soot, borderColor: color.hairline, borderWidth: 1, borderRadius: radius.m,
  },
  tail: { position: 'absolute', bottom: 16 },
  tailLeft: { left: -13 },
  tailRight: { right: -13, transform: [{ scaleX: -1 }] },
  unsaid: { color: 'transparent' },
});
