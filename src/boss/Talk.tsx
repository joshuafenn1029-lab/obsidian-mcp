import { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SPEAKER_NAMES, Speech } from '../coach';
import { veil } from '../components';
import { useCalm } from '../progression';
import { Icon, Txt, color, space } from '../theme';
import type { BossBattle, DialogueLine } from '../types/lesson';

export interface TalkProps {
  lines: readonly DialogueLine[];
  battle: BossBattle;
  /** The boss's name at this point; it may have changed. */
  bossName: string;
  /** What the last tap does. */
  last: string;
  /** Darkens whatever is behind the words. */
  shade?: boolean;
  onDone: () => void;
}

/** A few lines, one at a time. A tap finishes the line, the next one goes on. */
export function Talk({ lines, battle, bossName, last, shade = false, onDone }: TalkProps) {
  const calm = useCalm();
  const [at, setAt] = useState(0);
  const [whole, setWhole] = useState(calm);
  const line = lines[at];
  const silent = lines.length === 0;
  const spoken = line ? `${line.speaker === 'boss' ? bossName : SPEAKER_NAMES[line.speaker]}: ${line.text}` : '';

  useEffect(() => {
    if (silent) onDone();
    // Only when there was nothing to say in the first place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [silent]);
  useEffect(() => {
    if (spoken) AccessibilityInfo.announceForAccessibility(spoken);
  }, [spoken]);

  if (!line) return null;
  const more = at + 1 < lines.length;
  const tap = () => {
    if (!whole) {
      setWhole(true);
      return;
    }
    if (!more) {
      onDone();
      return;
    }
    setAt(at + 1);
    setWhole(calm);
  };
  const boss = line.speaker === 'boss';
  return (
    <Pressable style={styles.all} onPress={tap} accessibilityRole="button" accessibilityLabel={line.text} accessibilityHint={more ? 'Next line' : last}>
      {shade ? <LinearGradient colors={[veil(color.lampblack, 0), veil(color.lampblack, 0.94), color.lampblack]} locations={[0, 0.42, 1]} style={styles.shade} pointerEvents="none" /> : null}
      <Animated.View key={at} entering={calm ? undefined : FadeInDown.duration(200)} style={styles.line}>
        <Speech text={line.text} who={line.speaker} name={boss ? bossName : undefined} mood={line.mood} look={battle.look} portrait={!boss} typed={!whole} onDone={() => setWhole(true)} />
      </Animated.View>
      <View style={styles.foot}>
        <Txt variant="small" tint={color.moon}>{more ? 'Tap to go on' : last}</Txt>
        <Icon name="chevron-right" size={18} color={color.moon} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  all: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end', paddingHorizontal: space.l, paddingBottom: space.xl, gap: space.m, zIndex: 20 },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%' },
  line: { alignSelf: 'stretch' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 2, minHeight: 24 },
});
