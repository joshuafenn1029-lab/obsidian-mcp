/** CONTRACT (T4). The boss door, the fight, falling and winning. */
import { View } from 'react-native';
import type { BossScreenProps } from '../navigation/types';
import { Txt } from '../theme';

export function BossScreen({ route }: BossScreenProps) {
  return <View><Txt>{`Boss of lesson ${route.params.number}`}</Txt></View>;
}
