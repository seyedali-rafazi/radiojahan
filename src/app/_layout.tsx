import React, { useEffect } from 'react';
import { I18nManager, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Network from 'expo-network';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { COLORS } from '@/constants/theme';
import { useAppStore } from '@/store/useAppStore';

// Configure RTL at module initialization
try {
  I18nManager.allowRTL(true);
  if (!I18nManager.isRTL) {
    I18nManager.forceRTL(true);
  }
} catch {
  // Some web runtimes may ignore native I18nManager
}

SplashScreen.preventAutoHideAsync().catch(() => {});

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

 
const FONT_ASSETS = {
  'Vazirmatn-Regular': require('../../assets/fonts/Vazirmatn-Regular.ttf'),
  'Vazirmatn-Medium': require('../../assets/fonts/Vazirmatn-Medium.ttf'),
  'Vazirmatn-SemiBold': require('../../assets/fonts/Vazirmatn-SemiBold.ttf'),
  'Vazirmatn-Bold': require('../../assets/fonts/Vazirmatn-Bold.ttf'),
  'Vazirmatn-ExtraBold': require('../../assets/fonts/Vazirmatn-ExtraBold.ttf'),
};
 

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);
  const hydrate = useAppStore((s) => s.hydrate);
  const setOffline = useAppStore((s) => s.setOffline);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    let mounted = true;
    Network.getNetworkStateAsync()
      .then((state) => {
        if (mounted) {
          setOffline(state.isConnected === false);
        }
      })
      .catch(() => {});

    const sub = Network.addNetworkStateListener((state) => {
      if (mounted) {
        setOffline(state.isConnected === false);
      }
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, [setOffline]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <QueryClientProvider client={queryClient}>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: COLORS.background },
                animation: 'fade',
              }}
            >
              <Stack.Screen name="index" options={{ animation: 'fade' }} />
              <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
              <Stack.Screen
                name="country/[code]"
                options={{ animation: 'slide_from_left' }}
              />
              <Stack.Screen
                name="player"
                options={{
                  presentation: 'fullScreenModal',
                  animation: 'slide_from_bottom',
                }}
              />
              <Stack.Screen name="search" options={{ animation: 'fade_from_bottom' }} />
              <Stack.Screen name="map" options={{ animation: 'fade' }} />
              <Stack.Screen name="about" options={{ animation: 'slide_from_left' }} />
            </Stack>
          </QueryClientProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
