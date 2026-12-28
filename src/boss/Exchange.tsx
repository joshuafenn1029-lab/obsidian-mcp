import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Speech } from '../coach';
import { mix } from '../components';
import { useCalm } from '../progression';
import { Icon, Txt, color, radius, space, type IconName } from '../theme';
import type { BossBattle } from '../types/lesson';
import type { Note } from './useFight';

const BRIEF = 1700;
/** A finger still busy with the board should not wipe the answer away. */
const GRACE = 380;

export interface ExchangeProps {
  note: Note;
  battle: BossBattle;
  bossName: string;
  /** Height above the board that the words may cover without hiding anything that matters. */
  room: number;
  /** What the next tap leads to. */
  next: string;
  onDone: () => void;
}

export function Exchange({ note, battle, bossName, room, next, onDone }: ExchangeProps) {
  const calm = useCalm();
  const [height, setHeight] = useState(0);
  const born = useRef(Date.now());
  const brief = note.text === undefined;

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility([note.critical ? 'Critical hit' : note.good ? 'Hit' : `A blow from ${bossName}`, note.text ?? note.bark].join('. '));
    if (!brief) return;
    const timer = setTimeout(onDone, BRIEF);
    return () => clearTimeout(timer);
    // Lives as long as its note: the parent gives each one its own key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = () => {
    if (Date.now() - born.current >= GRACE) onDone();
  };

  return (
    <Pressable style={styles.all} onPress={tap} accessibilityRole="button" accessibilityLabel={note.text ?? note.bark} accessibilityHint={next}>
      <View onLayout={(event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height)} style={[styles.words, { marginTop: Math.max(space.xs, room - height) }]}>
        <Animated.View entering={calm ? undefined : FadeInDown.duration(170)}>
          <Speech text={note.bark} who="boss" look={battle.look} mood={note.good ? 'shocked' : 'smug'} portrait={false} typed={false} />
        </Animated.View>
        {note.text === undefined ? null : (
          <Animated.View entering={calm ? undefined : FadeIn.duration(200).delay(140)} style={[styles.reply, { borderColor: note.good ? color.verdigris : color.wax, backgroundColor: mix(note.good ? color.verdigrisDeep : color.waxDeep, color.lampblack, 0.55) }]}>
            <View style={styles.verdict}>
              <Icon name={note.good ? 'check' : 'x'} size={20} color={note.good ? color.verdigrisBright : color.waxBright} strokeWidth={3} />
              <Txt variant="body" style={styles.text}>{note.text}</Txt>
            </View>
            <View style={styles.foot}>
              {note.xp ? <Txt variant="label" tint={color.lanternGlow}>{`+${note.xp} XP`}</Txt> : null}
              {note.critical ? <Detail icon="zap" tint={color.lantern} text="Critical hit" /> : null}
              {note.mended ? <Detail icon="undo-2" tint={color.waxBright} text="It mends. One round comes back" /> : null}
              <View style={styles.next}>
                <Txt variant="small" tint={color.boneDim}>{next}</Txt>
                <Icon name="chevron-right" size={18} color={color.boneDim} />
              </View>
            </View>
          </Animated.View>
        )}
      </View>
    </Pressable>
  );
}

function Detail({ icon, tint, text }: { icon: IconName; tint: string; text: string }) {
  return (
    <View style={styles.detail}>
      <Icon name={icon} size={16} color={tint} strokeWidth={2.6} />
      <Txt variant="small" tint={tint}>{text}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  all: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 25 },
  words: { marginHorizontal: space.s, gap: 6 },
  reply: { borderWidth: 1, borderLeftWidth: 4, borderRadius: radius.m, paddingHorizontal: space.m, paddingTop: space.s, paddingBottom: 6, gap: 4 },
  verdict: { flexDirection: 'row', gap: space.s },
  text: { flex: 1 },
  foot: { flexDirection: 'row', alignItems: 'center', minHeight: 22, gap: space.m },
  detail: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  next: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 2 },
});
