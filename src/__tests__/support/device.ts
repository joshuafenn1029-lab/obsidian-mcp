/** Loaded before every test file. Stands in for what a phone has and this machine does not; everything else in the tests is real. */
import type { ComponentClass } from 'react';
import type { ViewProps, ViewStyle } from 'react-native';

type Views = { default: ComponentClass<ViewProps> };
type NativeModules = { default: { DeviceInfo: { getConstants: () => object } } };

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
}));

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// Gestures are handed to a native UI thread that is not here. Reanimated runs them in JavaScript instead.
jest.mock('react-native-gesture-handler/lib/module/handlers/gestures/installUIRuntimeBindings', () => ({
  installUIRuntimeBindings: () => {},
}));

// Left alone, animations here draw a thousand frames a second, and a minute of game time takes a minute of real time.
jest.mock('react-native-worklets/lib/module/runLoop/uiRuntime/mockedRequestAnimationFrame', () => ({
  mockedRequestAnimationFrame: (draw: (now: number) => void) => setTimeout(() => draw(performance.now()), 16),
}));

/** An ordinary phone, held upright. */
const SCREEN = { width: 390, height: 844, scale: 3, fontScale: 1 };
const { DeviceInfo } = (require('react-native/Libraries/BatchedBridge/NativeModules') as NativeModules).default;
DeviceInfo.getConstants = () => ({ Dimensions: { window: SCREEN, screen: SCREEN } });

/** Nothing here measures layout, so a view that asks for its size is told one that would fit on that phone. */
jest.mock('react-native/Libraries/Components/View/View', () => {
  const { default: View } = jest.requireActual<Views>('@react-native/jest-preset/jest/mocks/View');
  const { StyleSheet } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: class extends View {
      private told = '';
      private tell() {
        const { width, height, flex, flexGrow }: ViewStyle = StyleSheet.flatten(this.props.style) ?? {};
        const layout = {
          x: 0,
          y: 0,
          width: typeof width === 'number' ? width : 358,
          height: typeof height === 'number' ? height : flex || flexGrow ? 700 : 48,
        };
        if (this.told === JSON.stringify(layout)) return;
        this.told = JSON.stringify(layout);
        this.props.onLayout?.({ nativeEvent: { layout } } as Parameters<NonNullable<ViewProps['onLayout']>>[0]);
      }
      componentDidMount() { this.tell(); }
      componentDidUpdate() { this.tell(); }
    },
  };
});

/** Knows whether it is playing, and makes no sound. */
class SilentPlayer extends globalThis.expo.SharedObject {
  playing = false;
  isLoaded = true;
  currentTime = 0;
  volume = 1;
  play() { this.playing = true; }
  pause() { this.playing = false; }
  async seekTo(seconds: number) { this.currentTime = seconds; }
  replace() {}
  setPlaybackRate() {}
  remove() { this.playing = false; }
}
class SilentRecorder extends globalThis.expo.SharedObject {
  async prepareToRecordAsync() {}
  record() {}
}

// Expo's preset fakes the functions of its audio module but not the classes, and expo-audio needs those to load.
Object.assign(globalThis.expo.modules, {
  ExpoAudio: {
    AudioPlayer: SilentPlayer,
    AudioRecorder: SilentRecorder,
    AudioPlaylist: SilentPlayer,
    AudioStream: SilentRecorder,
    setAudioModeAsync: async () => {},
    setIsAudioActiveAsync: async () => {},
    preload: async () => {},
  },
});
