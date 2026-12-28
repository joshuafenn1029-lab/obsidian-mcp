/** Development only: try one module on its own in the browser, e.g. http://localhost:8081/?lab=board */
import { Suspense, lazy, type ComponentType } from 'react';
import { ScrollView } from 'react-native';
import { Txt, color } from '../theme';

const LABS: Record<string, ComponentType> = {
  board: lazy(() => import('./board.lab')),
  ui: lazy(() => import('./ui.lab')),
  cast: lazy(() => import('./cast.lab')),
  boss: lazy(() => import('./boss.lab')),
};

export function labName(): string | null {
  return typeof window !== 'undefined' && window.location ? new URLSearchParams(window.location.search).get('lab') : null;
}

export function Lab({ name }: { name: string }) {
  const Body = LABS[name];
  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.lampblack }} contentContainerStyle={{ padding: 16, gap: 16 }}>
      {Body ? <Suspense fallback={<Txt>Loading</Txt>}><Body /></Suspense> : <Txt>{`No lab called ${name}`}</Txt>}
    </ScrollView>
  );
}
