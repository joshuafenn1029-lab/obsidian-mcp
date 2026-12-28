import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type TabParams = {
  /** The map. */
  Climb: undefined;
  /** Free games against the bots. */
  Spar: undefined;
  Shop: undefined;
  /** Level, streak, records and settings. */
  You: undefined;
};

export type RootParams = {
  Tabs: NavigatorScreenParams<TabParams> | undefined;
  /** The steps. Replaces itself with Boss when they are done. */
  Lesson: { number: number };
  /** The door and the fight. Replaces itself with Results on a win. */
  Boss: { number: number };
  /** Reads `useProgress().result`. */
  Results: { number: number };
};

export type LessonScreenProps = NativeStackScreenProps<RootParams, 'Lesson'>;
export type BossScreenProps = NativeStackScreenProps<RootParams, 'Boss'>;
export type ResultsScreenProps = NativeStackScreenProps<RootParams, 'Results'>;
export type TabScreenProps<T extends keyof TabParams> = CompositeScreenProps<
  BottomTabScreenProps<TabParams, T>,
  NativeStackScreenProps<RootParams>
>;
