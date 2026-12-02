import React, { useMemo } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { getThemePalette } from '@/constants/theme';
import { useAppStore } from '@/store/useAppStore';

interface CosmicBackgroundProps {
  children: React.ReactNode;
  style?: ViewStyle;
  showTopGlow?: boolean;
}

// Deterministic sparse starfield coordinates (subtle, low-noise, zero runtime randomness)
const STARS = [
  { x: '8%', y: '7%', size: 1.5, opacity: 0.45 },
  { x: '22%', y: '14%', size: 1.2, opacity: 0.3 },
  { x: '38%', y: '6%', size: 2, opacity: 0.55 },
  { x: '61%', y: '11%', size: 1.3, opacity: 0.35 },
  { x: '84%', y: '9%', size: 1.8, opacity: 0.5 },
  { x: '91%', y: '21%', size: 1.2, opacity: 0.3 },
  { x: '14%', y: '28%', size: 1.4, opacity: 0.32 },
  { x: '76%', y: '26%', size: 1.6, opacity: 0.4 },
  { x: '5%', y: '44%', size: 1.3, opacity: 0.28 },
  { x: '94%', y: '41%', size: 1.5, opacity: 0.35 },
  { x: '18%', y: '62%', size: 1.2, opacity: 0.25 },
  { x: '86%', y: '58%', size: 1.4, opacity: 0.3 },
  { x: '11%', y: '81%', size: 1.5, opacity: 0.28 },
  { x: '79%', y: '77%', size: 1.3, opacity: 0.26 },
  { x: '52%', y: '19%', size: 1.1, opacity: 0.28 },
  { x: '29%', y: '36%', size: 1.2, opacity: 0.25 },
  { x: '68%', y: '34%', size: 1.3, opacity: 0.3 },
  { x: '45%', y: '88%', size: 1.2, opacity: 0.22 },
] as const;

export const CosmicBackground: React.FC<CosmicBackgroundProps> = ({
  children,
  style,
  showTopGlow = true,
}) => {
  const themeVariant = useAppStore((s) => s.settings.themeVariant);
  const palette = useMemo(() => getThemePalette(themeVariant), [themeVariant]);

  return (
    <View style={[styles.root, { backgroundColor: palette.background }, style]}>
      <LinearGradient
        colors={palette.backgroundGradient}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />

      {showTopGlow ? (
        <LinearGradient
          colors={palette.topGlowColors}
          locations={[0, 0.45, 1]}
          style={styles.topGlow}
          pointerEvents="none"
        />
      ) : null}

      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {STARS.map((star, idx) => (
          <View
            key={idx}
            style={[
              styles.star,
              {
                left: star.x,
                top: star.y,
                width: star.size,
                height: star.size,
                borderRadius: star.size,
                opacity: star.opacity,
              },
            ]}
          />
        ))}
      </View>

      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    direction: 'rtl',
  },
  topGlow: {
    position: 'absolute',
    top: -40,
    left: -40,
    right: -40,
    height: 300,
  },
  star: {
    position: 'absolute',
    backgroundColor: '#DCEBFF',
  },
});
