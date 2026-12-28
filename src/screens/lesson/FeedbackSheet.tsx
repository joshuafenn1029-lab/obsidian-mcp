import { useEffect, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, mix, multiplierText } from '../../components';
import { Portrait } from '../../coach';
import { useCalm } from '../../progression';
import { Icon, MAX_WIDTH, Txt, color, space } from '../../theme';

export interface Feedback {
  good: boolean;
  title: string;
  text: string;
  xp?: number;
  multiplier?: number;
  /** The mistake that cost the last heart. */
  last?: boolean;
  /** Room above the sheet for the coach to stand on it. */
  perch?: boolean;
}

const COACH = 96;

const LOOKS = {
  good: { back: mix(color.verdigrisDeep, color.lampblack, 0.22), edge: color.verdigris, ink: color.verdigrisBright, icon: 'check' },
  bad: { back: mix(color.waxDeep, color.lampblack, 0.24), edge: color.wax, ink: color.waxBright, icon: 'x' },
} as const;

/** Slides up after every answer: verdigris with praise, wax with the reply. The board above it stays in sight. */
export function FeedbackSheet({ feedback, onContinue, children }: { feedback: Feedback; onContinue: () => void; /** Instead of the button. */ children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const calm = useCalm();
  const look = feedback.good ? LOOKS.good : LOOKS.bad;

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${feedback.title}. ${feedback.text}`);
  }, [feedback]);

  return (
    <Animated.View
      entering={calm ? undefined : SlideInDown.duration(230).delay(feedback.good ? 200 : 60)}
      exiting={calm ? undefined : SlideOutDown.duration(150)}
      style={[styles.sheet, { backgroundColor: look.back, borderTopColor: look.edge, paddingBottom: insets.bottom + space.l }]}
    >
      <View style={styles.column}>
        {feedback.perch ? (
          <View pointerEvents="none" style={styles.perch}>
            <Portrait who="coach" mood={feedback.good ? 'excited' : feedback.last ? 'sad' : 'shocked'} size={COACH} />
          </View>
        ) : null}
        <View style={styles.head}>
          <View style={[styles.seal, { backgroundColor: look.edge }]}>
            <Icon name={look.icon} size={20} strokeWidth={3.2} color={feedback.good ? color.lampblack : '#FFFFFF'} />
          </View>
          <Txt variant="prompt" tint={look.ink} style={styles.title}>
            {feedback.title}
          </Txt>
          {feedback.xp ? (
            <View accessible accessibilityLabel={`${feedback.xp} XP`} style={styles.gain}>
              <Txt variant="label" tint={color.lanternGlow}>{`+${feedback.xp} XP`}</Txt>
              {feedback.multiplier && feedback.multiplier > 1 ? (
                <Txt variant="small" tint={color.lantern}>
                  {multiplierText(feedback.multiplier)}
                </Txt>
              ) : null}
            </View>
          ) : null}
        </View>
        <Txt variant="body">{feedback.text}</Txt>
        {children ?? <Button label={feedback.good ? 'Continue' : 'Try again'} kind={feedback.good ? 'good' : 'danger'} onPress={onContinue} />}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 3, zIndex: 30, paddingTop: space.l, paddingHorizontal: space.l },
  column: { width: '100%', maxWidth: MAX_WIDTH - space.l * 2, alignSelf: 'center', gap: space.m },
  perch: { position: 'absolute', right: 0, top: -space.l - COACH + 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  seal: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1 },
  gain: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
});
