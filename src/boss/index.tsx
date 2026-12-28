/** CONTRACT (T4). The boss door, the fight, falling and winning. */
import { useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Screen } from '../components';
import { loadLesson } from '../data/lessons';
import type { BossScreenProps } from '../navigation/types';
import { Txt, color, space, worldOfLesson } from '../theme';
import { BossFlow } from './BossFlow';

export function BossScreen({ route, navigation }: BossScreenProps) {
  const { number } = route.params;
  const lesson = useMemo(() => loadLesson(number), [number]);
  const left = useRef(false);
  const leave = () => {
    if (left.current) return;
    left.current = true;
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Tabs');
  };
  if (!lesson) return <Bricked number={number} onLeave={leave} />;
  return <BossFlow lesson={lesson} onWon={() => navigation.replace('Results', { number })} onLeave={leave} />;
}

/** There is a square here, but nobody has built what is behind its door. */
function Bricked({ number, onLeave }: { number: number; onLeave: () => void }) {
  return (
    <Screen world={worldOfLesson(Math.max(1, number))} shade="page">
      <View style={styles.bricked}>
        <Txt variant="title">This door is bricked up</Txt>
        <Txt variant="body" tint={color.boneDim}>Nobody has moved in behind it yet. Come back when there is something to fight.</Txt>
        <Button label="Back to the climb" onPress={onLeave} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ bricked: { flex: 1, justifyContent: 'center', gap: space.l } });
