import React, { useCallback, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS, FONTS, RADIUS, SPACING } from '@/constants/theme';
import { AppHeader } from '@/components/layout/AppHeader';
import { CosmicBackground } from '@/components/ui/CosmicBackground';
import { CountryInfoPanel } from '@/components/ui/CountryInfoPanel';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { getCountryByCode } from '@/features/countries/data/countries';
import { EarthGlobe } from '@/features/globe/components/EarthGlobe';
import { EarthGlobeHandle, GlobeSelectedCountryPayload } from '@/features/globe/types/globe';
import { useCountryStationCounts } from '@/features/radio/hooks/useRadioQueries';
import { FA } from '@/localization/fa';
import { useAppStore } from '@/store/useAppStore';

export default function InteractiveWorldMapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const globeRef = useRef<EarthGlobeHandle>(null);

  const selectedCountryCode = useAppStore((s) => s.selectedCountryCode);
  const globeSelectionSeq = useAppStore((s) => s.globeSelectionSeq);
  const selectCountry = useAppStore((s) => s.selectCountry);

  const {
    data: countsMap,
    isLoading: isLoadingCounts,
    isError: isCountsError,
    refetch: refetchCounts,
  } = useCountryStationCounts();

  useEffect(() => {
    if (globeSelectionSeq === 0) return;
    const country = getCountryByCode(selectedCountryCode);
    if (country && globeRef.current) {
      globeRef.current.flyToCountry(country.code, country.lat, country.lng, country.nameFa, 2.2);
    }
  }, [globeSelectionSeq, selectedCountryCode]);

  const handleCountrySelected = useCallback(
    (payload: GlobeSelectedCountryPayload) => {
      Haptics.selectionAsync().catch(() => {});
      selectCountry(payload.code, false);
    },
    [selectCountry]
  );

  const selectedCount = countsMap ? (countsMap[selectedCountryCode] ?? 0) : undefined;

  return (
    <CosmicBackground showTopGlow={false}>
      {/* Full-bleed shared MapLibre 3D Globe with country callout pin */}
      <View style={StyleSheet.absoluteFill}>
        <EarthGlobe
          ref={globeRef}
          selectedCountryCode={selectedCountryCode}
          initialZoom={1.65}
          showMarkerLabel
          onCountrySelected={handleCountrySelected}
        />
      </View>

      {/* Top Overlay Header */}
      <View style={[styles.topOverlay, { paddingTop: insets.top }]} pointerEvents="box-none">
        <AppHeader
          title={FA.map.title}
          showBack
          onBack={() => router.back()}
          endSlot={
            <Pressable
              onPress={() => router.push('/search')}
              hitSlop={8}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              accessibilityLabel={FA.common.search}
            >
              <Ionicons name="search" size={19} color={COLORS.textPrimary} />
            </Pressable>
          }
        />
        <View style={styles.hintWrap} pointerEvents="none">
          <Text style={styles.hintText}>{FA.map.hint}</Text>
        </View>
      </View>

      {/* Side Floating Zoom + Reset Controls matching Screen 9 reference */}
      <View style={styles.sideControls}>
        <GlassPanel borderRadius={RADIUS.md} style={styles.zoomGroup}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              globeRef.current?.zoomIn();
            }}
            style={({ pressed }) => [styles.controlBtn, styles.controlDivider, pressed && styles.pressed]}
            accessibilityLabel={FA.map.zoomIn}
          >
            <Ionicons name="add" size={22} color={COLORS.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              globeRef.current?.zoomOut();
            }}
            style={({ pressed }) => [styles.controlBtn, pressed && styles.pressed]}
            accessibilityLabel={FA.map.zoomOut}
          >
            <Ionicons name="remove" size={22} color={COLORS.textPrimary} />
          </Pressable>
        </GlassPanel>

        <GlassPanel borderRadius={RADIUS.md} style={styles.resetGroup}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              globeRef.current?.resetGlobe();
            }}
            style={({ pressed }) => [styles.controlBtn, pressed && styles.pressed]}
            accessibilityLabel={FA.map.reset}
          >
            <Ionicons name="locate-outline" size={20} color={COLORS.neonBlue} />
          </Pressable>
        </GlassPanel>
      </View>

      {/* Bottom Floating Selected Country Panel */}
      <View
        style={[styles.bottomPanel, { paddingBottom: Math.max(insets.bottom + 14, 20) }]}
        pointerEvents="box-none"
      >
        <CountryInfoPanel
          countryCode={selectedCountryCode}
          stationCount={selectedCount}
          isLoadingCount={isLoadingCounts}
          isCountError={isCountsError}
          onRetryCount={() => void refetchCounts()}
          onViewStations={() => router.push(`/country/${selectedCountryCode}`)}
        />
      </View>
    </CosmicBackground>
  );
}

const styles = StyleSheet.create({
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(13, 23, 41, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintWrap: {
    alignItems: 'center',
    marginTop: 2,
  },
  hintText: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    color: COLORS.textSecondary,
    backgroundColor: 'rgba(5, 9, 20, 0.72)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  sideControls: {
    position: 'absolute',
    right: SPACING.md,
    bottom: 130,
    gap: SPACING.sm,
    zIndex: 10,
  },
  zoomGroup: {
    width: 44,
    overflow: 'hidden',
  },
  resetGroup: {
    width: 44,
    overflow: 'hidden',
  },
  controlBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  bottomPanel: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    bottom: 0,
    zIndex: 10,
  },
  pressed: {
    opacity: 0.75,
  },
});
