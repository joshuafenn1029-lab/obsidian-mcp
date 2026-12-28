/** CONTRACT (T2). One component per route; see src/navigation/types.ts. */
import { View } from 'react-native';
import type { LessonScreenProps, ResultsScreenProps, TabScreenProps } from '../navigation/types';
import { Txt } from '../theme';

const Placeholder = ({ name }: { name: string }) => <View><Txt variant="title">{name}</Txt></View>;

/** The climb. */
export const ClimbScreen = (_: TabScreenProps<'Climb'>) => <Placeholder name="The climb" />;
export const LessonScreen = ({ route }: LessonScreenProps) => <Placeholder name={`Lesson ${route.params.number}`} />;
export const ResultsScreen = (_: ResultsScreenProps) => <Placeholder name="Results" />;
export const SparScreen = (_: TabScreenProps<'Spar'>) => <Placeholder name="Spar" />;
export const ShopScreen = (_: TabScreenProps<'Shop'>) => <Placeholder name="Shop" />;
export const YouScreen = (_: TabScreenProps<'You'>) => <Placeholder name="You" />;
