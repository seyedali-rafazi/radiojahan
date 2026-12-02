import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { COLORS } from '@/constants/theme';
import { BottomNavigation, MainTabKey } from '@/components/navigation/BottomNavigation';
import { MiniPlayer } from '@/features/player/components/MiniPlayer';

type TabBarFn = NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>;
type TabBarArgs = Parameters<TabBarFn>[0];

function CustomTabBar({ state }: TabBarArgs) {
  const router = useRouter();
  const currentRoute = state.routes[state.index]?.name as MainTabKey | undefined;
  const activeTab: MainTabKey = currentRoute ?? 'explore';

  const handleSelectTab = (tab: MainTabKey) => {
    router.navigate(`/${tab}`);
  };

  return (
    <View style={styles.bottomDock} pointerEvents="box-none">
      <MiniPlayer />
      <BottomNavigation activeTab={activeTab} onSelectTab={handleSelectTab} />
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        lazy: false, // Keeps Explore WebView alive across tab switches!
        sceneStyle: { backgroundColor: COLORS.background, direction: 'rtl' },
      }}
    >
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="favorites" />
      <Tabs.Screen name="recent" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bottomDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    direction: 'rtl',
  },
});
