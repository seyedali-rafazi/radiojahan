import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS, FONTS, LAYOUT, RADIUS, SPACING } from '@/constants/theme';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { FA } from '@/localization/fa';
import { RTL_CONTAINER_STYLE } from '@/utils/rtl';

export type MainTabKey = 'explore' | 'favorites' | 'recent' | 'settings';

interface BottomNavigationProps {
  activeTab: MainTabKey;
  onSelectTab: (tab: MainTabKey) => void;
}

const NAV_ITEMS: {
  key: MainTabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconActive: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'explore', label: FA.nav.explore, icon: 'planet-outline', iconActive: 'planet' },
  { key: 'favorites', label: FA.nav.favorites, icon: 'heart-outline', iconActive: 'heart' },
  { key: 'recent', label: FA.nav.recent, icon: 'time-outline', iconActive: 'time' },
  { key: 'settings', label: FA.nav.settings, icon: 'settings-outline', iconActive: 'settings' },
];

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.outer, RTL_CONTAINER_STYLE, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <GlassPanel borderRadius={RADIUS.xl} style={styles.bar}>
        <View style={styles.row}>
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  if (!active) {
                    Haptics.selectionAsync().catch(() => {});
                    onSelectTab(item.key);
                  }
                }}
                style={({ pressed }) => [styles.item, pressed && styles.pressed]}
              >
                <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
                  <Ionicons
                    name={active ? item.iconActive : item.icon}
                    size={21}
                    color={active ? COLORS.neonBlue : COLORS.textMuted}
                  />
                </View>
                <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
                  {item.label}
                </Text>
                {active ? <View style={styles.activeDot} /> : null}
              </Pressable>
            );
          })}
        </View>
      </GlassPanel>
    </View>
  );
};

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: SPACING.md,
    paddingTop: 4,
    backgroundColor: 'transparent',
  },
  bar: {
    height: LAYOUT.bottomNavHeight,
    justifyContent: 'center',
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    gap: 2,
    position: 'relative',
  },
  iconWrap: {
    width: 36,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: 'rgba(39, 200, 255, 0.14)',
  },
  label: {
    fontFamily: FONTS.medium,
    fontSize: 10.5,
    color: COLORS.textMuted,
  },
  labelActive: {
    fontFamily: FONTS.bold,
    color: COLORS.neonBlue,
  },
  activeDot: {
    position: 'absolute',
    bottom: 4,
    width: 16,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: COLORS.neonBlue,
  },
  pressed: {
    opacity: 0.75,
  },
});
