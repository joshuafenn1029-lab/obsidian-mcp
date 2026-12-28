/** Import this first to leave every picture blank. It halves the time a test takes; the tour and the start-up draw everything. */
import type { PropsWithChildren } from 'react';
import type { ViewProps } from 'react-native';

jest.mock('react-native-svg', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const Blank = ({ children: _picture, ...props }: PropsWithChildren<ViewProps>) => createElement(View, props);
  return { ...jest.requireActual<typeof import('react-native-svg')>('react-native-svg'), __esModule: true, default: Blank, Svg: Blank };
});
