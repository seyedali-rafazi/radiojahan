import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '@/constants/theme';

interface AudioWaveProps {
  active: boolean;
  height?: number;
}

// Symmetric bell-curve visual profile matching the Now Playing reference wave
const BAR_WEIGHTS = [
  0.16, 0.22, 0.30, 0.24, 0.38, 0.50, 0.42, 0.62, 0.78, 0.68,
  0.92, 1.0, 0.86, 0.96, 0.74, 0.62, 0.48, 0.54, 0.36, 0.28,
  0.22, 0.16,
];

const WaveBar: React.FC<{ weight: number; index: number; active: boolean; maxHeight: number }> = ({
  weight,
  index,
  active,
  maxHeight,
}) => {
  const level = useSharedValue(0.18);

  useEffect(() => {
    if (active) {
      const duration = 420 + (index % 5) * 110;
      const minScale = Math.max(0.14, weight * 0.32);
      const peakScale = Math.min(1, weight * 1.02);
      level.value = withDelay(
        (index * 45) % 360,
        withRepeat(
          withSequence(
            withTiming(peakScale, { duration, easing: Easing.inOut(Easing.sin) }),
            withTiming(minScale, { duration: duration * 0.92, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          true
        )
      );
    } else {
      level.value = withTiming(Math.max(0.12, weight * 0.22), {
        duration: 320,
        easing: Easing.out(Easing.cubic),
      });
    }
  }, [active, index, level, weight]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: Math.max(5, level.value * maxHeight),
    opacity: active ? 0.55 + level.value * 0.45 : 0.35,
  }));

  return (
    <Animated.View style={[styles.barWrap, animatedStyle]}>
      <LinearGradient
        colors={[COLORS.neonBlue, COLORS.primary, 'rgba(22, 139, 255, 0.35)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.barFill}
      />
    </Animated.View>
  );
};

export const AudioWave: React.FC<AudioWaveProps> = ({ active, height = 56 }) => {
  return (
    <View style={[styles.container, { height }]} accessibilityElementsHidden>
      {BAR_WEIGHTS.map((weight, idx) => (
        <WaveBar key={idx} weight={weight} index={idx} active={active} maxHeight={height} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 16,
  },
  barWrap: {
    width: 3.5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    flex: 1,
    borderRadius: 3,
  },
});
