import { AlegreyaSans_500Medium, AlegreyaSans_700Bold, AlegreyaSans_800ExtraBold } from '@expo-google-fonts/alegreya-sans';
import { IMFellDoublePica_400Regular_Italic } from '@expo-google-fonts/im-fell-double-pica';
import { IMFellGreatPrimerSC_400Regular } from '@expo-google-fonts/im-fell-great-primer-sc';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Suspense, lazy, useEffect } from 'react';
import { AppState, Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { preloadAudio } from './src/audio';
import { Navigation } from './src/navigation';
import { useProgress } from './src/progression';
import { color } from './src/theme';

void SplashScreen.preventAutoHideAsync().catch(() => {});

const lab = __DEV__ && Platform.OS === 'web' ? new URLSearchParams(window.location.search).get('lab') : null;
const Lab = lazy(() => import('./src/dev/Labs').then((m) => ({ default: m.Lab })));

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    IMFellGreatPrimerSC_400Regular,
    IMFellDoublePica_400Regular_Italic,
    AlegreyaSans_500Medium,
    AlegreyaSans_700Bold,
    AlegreyaSans_800ExtraBold,
  });
  const saveRead = useProgress((s) => s.ready);
  const refresh = useProgress((s) => s.refresh);
  const ready = (fontsLoaded || fontError !== null) && saveRead;

  useEffect(() => {
    void preloadAudio();
  }, []);

  useEffect(() => {
    if (!ready) return;
    refresh();
    void SplashScreen.hideAsync().catch(() => {});
    const watcher = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => watcher.remove();
  }, [ready, refresh]);

  if (!ready) return null;
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        {lab ? <Suspense fallback={null}><Lab name={lab} /></Suspense> : <Navigation />}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: color.lampblack } });
