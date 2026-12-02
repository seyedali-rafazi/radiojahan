import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { COLORS, FONTS, RADIUS, SPACING } from '@/constants/theme';
import { FA } from '@/localization/fa';

interface LiveBadgeProps {
  active?: boolean;
  label?: string;
  compact?: boolean;
}

export const LiveBadge: React.FC<LiveBadgeProps> = ({
  active = true,
  label = FA.common.live,
  compact = false,
}) => {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (active) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(0.35, { duration: 850, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 850, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    } else {
      pulse.value = 0.5;
    }
  }, [active, pulse]);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
    transform: [{ scale: 0.85 + pulse.value * 0.25 }],
  }));

  return (
    <View style={[styles.badge, compact && styles.compact]}>
      <Animated.View
        style={[
          styles.dot,
          { backgroundColor: active ? COLORS.neonBlue : COLORS.textMuted },
          dotStyle,
        ]}
      />
      <Text style={[styles.label, compact && styles.compactLabel]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(22, 139, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.42)',
  },
  compact: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    shadowColor: COLORS.neonBlue,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 5,
  },
  label: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.neonBlue,
  },
  compactLabel: {
    fontSize: 11,
  },
});
