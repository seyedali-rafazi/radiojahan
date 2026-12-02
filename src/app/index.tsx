import React, { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { COLORS, FONTS, SPACING } from '@/constants/theme';
import { RadioTowerLogo } from '@/components/ui/RadioTowerLogo';
import { loadGlobeAssets } from '@/features/globe/services/globeAssets';
import { FA } from '@/localization/fa';
import { discoverApiServers } from '@/services/api/radioBrowser';
import { useAppStore } from '@/store/useAppStore';

 
const EARTH_HORIZON_IMAGE = require('../../assets/images/earth-horizon.jpg');
 

export default function SplashRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const hydrated = useAppStore((s) => s.hydrated);
  const spin = useSharedValue(0);
  const [preloadDone, setPreloadDone] = useState(false);
  const hasNavigatedRef = useRef(false);

  useEffect(() => {
    spin.value = withRepeat(
      withTiming(360, { duration: 1350, easing: Easing.linear }),
      -1,
      false
    );
  }, [spin]);

  // Run preload exactly once on mount (with a hard ceiling so slow/offline discovery never stalls splash)
  useEffect(() => {
    let active = true;
    const ceilingTimer = setTimeout(() => {
      if (active) setPreloadDone(true);
    }, 2400);

    Promise.allSettled([
      loadGlobeAssets(),
      discoverApiServers(),
      new Promise<void>((resolve) => setTimeout(resolve, 1300)),
    ]).then(() => {
      if (active) {
        clearTimeout(ceilingTimer);
        setPreloadDone(true);
      }
    });

    return () => {
      active = false;
      clearTimeout(ceilingTimer);
    };
  }, []);

  useEffect(() => {
    if (hydrated && preloadDone && !hasNavigatedRef.current) {
      hasNavigatedRef.current = true;
      router.replace('/explore');
    }
  }, [hydrated, preloadDone, router]);

  const spinnerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  return (
    <View style={styles.root}>
      {/* Realistic Earth horizon filling the lower portion of the cosmic sky */}
      <Image
        source={EARTH_HORIZON_IMAGE}
        style={styles.earthBg}
        resizeMode="cover"
      />

      {/* Smooth cosmic vignette blending top space cleanly */}
      <LinearGradient
        colors={['#050914', 'rgba(5, 9, 20, 0.72)', 'rgba(5, 9, 20, 0.1)', 'rgba(5, 9, 20, 0.45)']}
        locations={[0, 0.34, 0.65, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Top centered brand lockup matching Splash reference */}
      <View style={[styles.brandBlock, { paddingTop: insets.top + 64 }]}>
        <Animated.View entering={FadeIn.duration(550)} style={styles.logoGlow}>
          <RadioTowerLogo size={76} />
        </Animated.View>

        <Animated.Text entering={FadeInDown.delay(140).duration(550)} style={styles.appTitle}>
          {FA.appName}
        </Animated.Text>

        <Animated.Text entering={FadeInDown.delay(240).duration(550)} style={styles.appSubtitle}>
          {FA.appTagline}
        </Animated.Text>
      </View>

      {/* Subtle circular cyan loading ring over lower Earth */}
      <View style={[styles.spinnerArea, { paddingBottom: Math.max(insets.bottom + 36, 48) }]}>
        <Animated.View style={spinnerStyle}>
          <Svg width={40} height={40} viewBox="0 0 40 40">
            <Circle
              cx="20"
              cy="20"
              r="16"
              stroke="rgba(39, 200, 255, 0.2)"
              strokeWidth="2.6"
              fill="none"
            />
            <Circle
              cx="20"
              cy="20"
              r="16"
              stroke={COLORS.neonBlue}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeDasharray="62 100"
              fill="none"
            />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    direction: 'rtl',
    backgroundColor: COLORS.background,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  earthBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  brandBlock: {
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  logoGlow: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(22, 139, 255, 0.08)',
    marginBottom: SPACING.sm,
  },
  appTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 34,
    lineHeight: 48,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  appSubtitle: {
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  spinnerArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
