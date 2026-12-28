import { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { BossFigure, Speech, remark } from '../coach';
import { Button, Screen, useBackButton } from '../components';
import { useCalm } from '../progression';
import { Icon, Txt, color, space, type IconName } from '../theme';
import type { BossBattle, WorldId } from '../types/lesson';
import type { Toll } from './useFight';

export interface FallenProps {
  battle: BossBattle;
  bossName: string;
  world: WorldId;
  secondPhase: boolean;
  toll: Toll;
  /** False while the big moment is still going on in front. */
  shown: boolean;
  onRetry: () => void;
  onLeave: () => void;
}

/** After the fall: who did it, what it cost, and two ways to go. */
export function Fallen({ battle, bossName, world, secondPhase, toll, shown, onRetry, onLeave }: FallenProps) {
  const calm = useCalm();
  const { height } = useWindowDimensions();
  useBackButton(shown, onLeave);
  const seen = useSharedValue(Number(shown));
  useEffect(() => {
    seen.set(calm ? Number(shown) : withTiming(Number(shown), { duration: 260 }));
  }, [shown, calm, seen]);
  const appearing = useAnimatedStyle(() => ({ opacity: seen.get() }));
  const gloat = battle.defeat.find((line) => line.speaker === 'boss');
  // The first time he says what was written for this fight. After that he has opinions of his own.
  const comfort = useMemo(() => {
    const written = battle.defeat.find((line) => line.speaker !== 'boss');
    const own = remark(toll.falls >= 3 ? 'fell-often' : 'fell', toll.falls);
    return toll.falls <= 1 && written ? written : { speaker: 'coach' as const, mood: 'determined' as const, text: own || written?.text || '' };
  }, [battle, toll.falls]);

  const costs: { icon: IconName; tint: string; text: string }[] = [];
  if (toll.dropped > 0) costs.push({ icon: 'tempi', tint: color.lantern, text: `${toll.dropped} tempi lie at the door. Win, and they are yours again` });
  if (toll.lost > 0) costs.push({ icon: 'heart-crack', tint: color.waxBright, text: `${toll.lost} tempi that lay there are gone` });
  if (costs.length === 0) costs.push({ icon: 'tempi', tint: color.boneDim, text: 'You carried no tempi, so nothing was lost' });
  if (toll.falls === 3) costs.push({ icon: 'lightbulb', tint: color.lanternGlow, text: 'Someone has left chalk notes on the floor in there' });
  const figure = Math.min(300, Math.max(120, height * 0.26));

  return (
    <Screen world={world} shade="fight">
      <Animated.View style={[styles.all, appearing]} pointerEvents={shown ? 'auto' : 'none'}>
        <ScrollView showsVerticalScrollIndicator={false} bounces={false} contentContainerStyle={styles.page}>
          <View style={styles.boss}>
            <BossFigure look={battle.look} size={figure} mood="smug" secondPhase={secondPhase} />
            {gloat ? <Speech text={gloat.text} who="boss" name={bossName} look={battle.look} mood={gloat.mood} portrait={false} typed={false} /> : null}
          </View>
          <View style={styles.costs}>
            {costs.map(({ icon, tint, text }) => (
              <View key={text} style={styles.cost}>
                <Icon name={icon} size={20} color={tint} />
                <Txt variant="small" style={styles.text}>{text}</Txt>
              </View>
            ))}
          </View>
          {comfort.text ? <Speech text={comfort.text} who={comfort.speaker} mood={comfort.mood} typed={false} /> : null}
          <View style={styles.choices}>
            <Button label="Try again" icon="rotate-ccw" onPress={onRetry} />
            <Button label="Leave" kind="bare" onPress={onLeave} />
          </View>
        </ScrollView>
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  all: { flex: 1 },
  page: { flexGrow: 1, justifyContent: 'flex-end', gap: space.l, paddingTop: space.m, paddingBottom: space.s },
  boss: { alignItems: 'center', gap: space.s },
  costs: { gap: space.s },
  cost: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  text: { flex: 1 },
  choices: { gap: space.s },
});
