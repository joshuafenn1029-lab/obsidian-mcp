import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { DarkTheme, NavigationContainer, type LinkingOptions, type Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { juice } from '../audio';
import { BossScreen } from '../boss';
import { ClimbScreen, LessonScreen, ResultsScreen, ShopScreen, SparScreen, YouScreen } from '../screens';
import { Icon, MAX_WIDTH, Txt, color, type IconName } from '../theme';
import type { RootParams, TabParams } from './types';

const Stack = createNativeStackNavigator<RootParams>();
const Tab = createBottomTabNavigator<TabParams>();

const theme: Theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: color.lampblack, card: color.soot, text: color.bone, border: color.hairline, primary: color.lantern },
};

/** Addresses for the browser build, so a screen can be opened directly while developing. */
const linking: LinkingOptions<RootParams> = {
  prefixes: [],
  config: {
    screens: {
      Tabs: { screens: { Climb: '', Spar: 'spar', Shop: 'shop', You: 'you' } },
      Lesson: { path: 'lesson/:number', parse: { number: Number } },
      Boss: { path: 'boss/:number', parse: { number: Number } },
      Results: { path: 'results/:number', parse: { number: Number } },
    },
  },
};

const TAB_ICONS: Record<keyof TabParams, IconName> = { Climb: 'map', Spar: 'swords', Shop: 'store', You: 'user-round' };

function TabBar({ state, navigation }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(bottom, 6) }]}>
      <View style={styles.row} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const active = state.index === index;
          const tint = active ? color.lantern : color.boneDim;
          const open = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (active || event.defaultPrevented) return;
            juice('tap');
            navigation.navigate(route.name, route.params);
          };
          return (
            <Pressable key={route.key} onPress={open} style={styles.tab} accessibilityRole="tab" accessibilityLabel={route.name} accessibilityState={{ selected: active }}>
              <Icon name={TAB_ICONS[route.name as keyof TabParams]} size={24} color={tint} strokeWidth={active ? 2.4 : 2} />
              <Txt variant="small" tint={tint}>{route.name}</Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Tabs() {
  return (
    <Tab.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Climb" component={ClimbScreen} />
      <Tab.Screen name="Spar" component={SparScreen} />
      <Tab.Screen name="Shop" component={ShopScreen} />
      <Tab.Screen name="You" component={YouScreen} />
    </Tab.Navigator>
  );
}

export function Navigation() {
  return (
    <NavigationContainer theme={theme} linking={__DEV__ && Platform.OS === 'web' ? linking : undefined} documentTitle={{ formatter: () => 'ChessQuest' }}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: color.lampblack } }}>
        <Stack.Screen name="Tabs" component={Tabs} />
        <Stack.Screen name="Lesson" component={LessonScreen} options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="Boss" component={BossScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="Results" component={ResultsScreen} options={{ gestureEnabled: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: color.soot, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.hairline },
  row: { flexDirection: 'row', width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 56, gap: 2, paddingTop: 6 },
});
