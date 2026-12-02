import React from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { getThemePalette, RADIUS, SHADOWS } from '@/constants/theme';
import { useAppStore } from '@/store/useAppStore';

interface GlassPanelProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  highlighted?: boolean;
  borderRadius?: number;
  noBlur?: boolean;
}

export const GlassPanel: React.FC<GlassPanelProps> = ({
  children,
  style,
  intensity = 28,
  highlighted = false,
  borderRadius = RADIUS.lg,
  noBlur = false,
}) => {
  const themeVariant = useAppStore((s) => s.settings.themeVariant);
  const palette = getThemePalette(themeVariant);

  const containerStyle: ViewStyle = {
    borderRadius,
    borderColor: highlighted ? palette.borderActive : palette.border,
  };

  if (Platform.OS === 'ios' && !noBlur) {
    return (
      <View style={[styles.wrapper, SHADOWS.glass, containerStyle, style]}>
        <BlurView
          intensity={intensity}
          tint="dark"
          style={[StyleSheet.absoluteFill, { borderRadius }]}
        />
        <View style={[{ backgroundColor: palette.iosTintBg, borderRadius }]}>{children}</View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.wrapper,
        { backgroundColor: palette.glassBg },
        SHADOWS.glass,
        containerStyle,
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    borderWidth: 1,
  },
});
