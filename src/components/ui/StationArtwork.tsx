import React, { useMemo, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS } from '@/constants/theme';

interface StationArtworkProps {
  uri?: string | null;
  name: string;
  size?: number;
  borderRadius?: number;
}

const ACCENT_PALETTES: [string, string][] = [
  ['#0F294D', '#16529A'],
  ['#12274A', '#1E3A8A'],
  ['#0E2F44', '#0F766E'],
  ['#1E1B4B', '#3730A3'],
  ['#162447', '#1F4068'],
  ['#1A2639', '#254E7A'],
];

export const StationArtwork: React.FC<StationArtworkProps> = React.memo(function StationArtwork({
  uri,
  name,
  size = 48,
  borderRadius = RADIUS.sm,
}) {
    const [failedUri, setFailedUri] = useState<string | null>(null);

    const normalizedUri = uri?.trim() || null;
    const hasValidUri = Boolean(
      normalizedUri &&
        (normalizedUri.startsWith('http://') || normalizedUri.startsWith('https://')) &&
        failedUri !== normalizedUri
    );

    const palette = useMemo<[string, string]>(() => {
      let hash = 0;
      for (let i = 0; i < name.length; i++) {
        hash = (hash * 31 + name.charCodeAt(i)) | 0;
      }
      return ACCENT_PALETTES[Math.abs(hash) % ACCENT_PALETTES.length];
    }, [name]);

    const initials = useMemo(() => {
      const words = name.trim().split(/\s+/).filter(Boolean);
      if (words.length >= 2) {
        return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
      }
      return (name.trim().slice(0, 2) || 'FM').toUpperCase();
    }, [name]);

    return (
      <View
        style={[
          styles.container,
          {
            width: size,
            height: size,
            borderRadius,
          },
        ]}
      >
        {hasValidUri ? (
          <Image
            source={{ uri: normalizedUri! }}
            style={[styles.image, { width: size, height: size, borderRadius }]}
            resizeMode="cover"
            onError={() => setFailedUri(normalizedUri)}
          />
        ) : (
          <LinearGradient
            colors={palette}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.fallback, { width: size, height: size, borderRadius }]}
          >
            {size >= 96 ? (
              <Ionicons name="radio" size={size * 0.36} color={COLORS.neonBlue} />
            ) : (
              <Text
                style={[
                  styles.initials,
                  { fontSize: Math.max(12, Math.round(size * 0.3)) },
                ]}
                numberOfLines={1}
              >
                {initials}
              </Text>
            )}
          </LinearGradient>
        )}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  image: {
    backgroundColor: '#FFFFFF',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: FONTS.bold,
    color: COLORS.textPrimary,
    letterSpacing: 0.5,
  },
});
