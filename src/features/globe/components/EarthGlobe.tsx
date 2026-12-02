import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import WebView, { WebViewMessageEvent } from 'react-native-webview';
import { COLORS, FONTS, RADIUS, SPACING } from '@/constants/theme';
import { getCountryByCode } from '@/features/countries/data/countries';
import { getGlobeHtml } from '@/features/globe/services/globeAssets';
import {
  EarthGlobeHandle,
  GlobeSelectedCountryPayload,
  GlobeToRNMessage,
  RNToGlobeMessage,
} from '@/features/globe/types/globe';
import { FA } from '@/localization/fa';

interface EarthGlobeProps {
  selectedCountryCode: string;
  initialZoom?: number;
  showMarkerLabel?: boolean;
  onCountrySelected?: (payload: GlobeSelectedCountryPayload) => void;
  onInteractionChange?: (interacting: boolean) => void;
  onReady?: () => void;
  style?: StyleProp<ViewStyle>;
}

const MAX_AUTO_RETRIES = 2;

export const EarthGlobe = React.memo(
  forwardRef<EarthGlobeHandle, EarthGlobeProps>(function EarthGlobe(
    {
      selectedCountryCode,
      initialZoom = 1.35,
      showMarkerLabel = false,
      onCountrySelected,
      onInteractionChange,
      onReady,
      style,
    },
    ref
  ) {
    const webViewRef = useRef<WebView<Record<string, unknown>>>(null);
    const isReadyRef = useRef(false);
    const pendingMessagesRef = useRef<RNToGlobeMessage[]>([]);
    const initialCodeRef = useRef(selectedCountryCode);
    const syncedCodeRef = useRef(selectedCountryCode.toUpperCase());
    const autoRetryCountRef = useRef(0);

    const [html, setHtml] = useState<string | null>(null);
    const [isReady, setIsReady] = useState(false);
    const [errorText, setErrorText] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    const sendToWebView = useCallback((message: RNToGlobeMessage) => {
      if (!isReadyRef.current || !webViewRef.current) {
        pendingMessagesRef.current.push(message);
        return;
      }
      const js = `window.__radioGlobeReceive && window.__radioGlobeReceive(${JSON.stringify(message)}); true;`;
      webViewRef.current.injectJavaScript(js);
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        resetGlobe: () => sendToWebView({ type: 'RESET_GLOBE' }),
        selectCountry: (code, lat, lng, nameFa) => {
          syncedCodeRef.current = code.toUpperCase();
          sendToWebView({ type: 'SELECT_COUNTRY', payload: { code, lat, lng, nameFa } });
        },
        flyToCountry: (code, lat, lng, nameFa, zoom) => {
          syncedCodeRef.current = code.toUpperCase();
          sendToWebView({ type: 'FLY_TO_COUNTRY', payload: { code, lat, lng, nameFa, zoom } });
        },
        zoomIn: () => sendToWebView({ type: 'ZOOM_IN' }),
        zoomOut: () => sendToWebView({ type: 'ZOOM_OUT' }),
      }),
      [sendToWebView]
    );

    // Keep globe highlight synced when selectedCountryCode changes from another screen (e.g. Map or Country screen)
    useEffect(() => {
      const normalized = selectedCountryCode.toUpperCase();
      if (!isReadyRef.current || syncedCodeRef.current === normalized) return;
      syncedCodeRef.current = normalized;
      const country = getCountryByCode(normalized);
      sendToWebView({
        type: 'SELECT_COUNTRY',
        payload: {
          code: normalized,
          lat: country?.lat,
          lng: country?.lng,
          nameFa: country?.nameFa,
        },
      });
    }, [selectedCountryCode, sendToWebView]);

    const loadHtml = useCallback(async () => {
      try {
        setErrorText(null);
        const country = getCountryByCode(initialCodeRef.current);
        const built = await getGlobeHtml({
          initialCountryCode: country?.code ?? 'DE',
          initialLat: country?.lat ?? 51.165,
          initialLng: country?.lng ?? 10.451,
          initialNameFa: country?.nameFa ?? 'آلمان',
          initialZoom,
          showMarkerLabel,
        });
        setHtml(built);
      } catch (err) {
        console.warn('[EarthGlobe] Failed to prepare globe HTML:', err);
        setErrorText('بارگذاری کره زمین با خطا مواجه شد.');
      }
    }, [initialZoom, showMarkerLabel]);

    useEffect(() => {
      void loadHtml();
    }, [loadHtml, reloadKey]);

    const handleMessage = useCallback(
      (event: WebViewMessageEvent) => {
        try {
          const msg = JSON.parse(event.nativeEvent.data) as GlobeToRNMessage;
          if (msg.type === 'GLOBE_READY') {
            isReadyRef.current = true;
            autoRetryCountRef.current = 0;
            setIsReady(true);
            setErrorText(null);
            // Flush queued commands
            const queued = pendingMessagesRef.current.splice(0);
            for (const m of queued) {
              sendToWebView(m);
            }
            onReady?.();
          } else if (msg.type === 'COUNTRY_SELECTED') {
            syncedCodeRef.current = msg.payload.code.toUpperCase();
            onCountrySelected?.(msg.payload);
          } else if (msg.type === 'GLOBE_TOUCH_START') {
            onInteractionChange?.(true);
          } else if (msg.type === 'GLOBE_TOUCH_END') {
            onInteractionChange?.(false);
          } else if (msg.type === 'GLOBE_ERROR') {
            onInteractionChange?.(false);
            setErrorText('خطا در رندر سه‌بعدی کره زمین.');
          }
        } catch {
          // Ignore malformed bridge messages
        }
      },
      [onCountrySelected, onInteractionChange, onReady, sendToWebView]
    );

    const handleManualRetry = useCallback(() => {
      autoRetryCountRef.current = 0;
      isReadyRef.current = false;
      setIsReady(false);
      setErrorText(null);
      setReloadKey((k) => k + 1);
    }, []);

    const handleProcessCrash = useCallback(() => {
      onInteractionChange?.(false);
      isReadyRef.current = false;
      setIsReady(false);
      if (autoRetryCountRef.current < MAX_AUTO_RETRIES) {
        autoRetryCountRef.current += 1;
        setReloadKey((k) => k + 1);
      } else {
        setErrorText('نمای سه‌بعدی کره زمین متوقف شد. برای تلاش مجدد لمس کنید.');
      }
    }, [onInteractionChange]);

    return (
      <View style={[styles.container, style]} pointerEvents="box-none">
        {html && !errorText ? (
          <WebView<Record<string, unknown>>
            key={reloadKey}
            ref={webViewRef}
            source={{ html, baseUrl: Platform.OS === 'android' ? 'https://localhost/' : undefined }}
            style={styles.webview}
            originWhitelist={['*']}
            javaScriptEnabled
            domStorageEnabled
            allowFileAccess
            allowUniversalAccessFromFileURLs
            allowsInlineMediaPlayback
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            androidLayerType="hardware"
            onMessage={handleMessage}
            onContentProcessDidTerminate={handleProcessCrash}
            onRenderProcessGone={handleProcessCrash}
            onError={() => {
              onInteractionChange?.(false);
              setErrorText('خطا در بارگذاری نمای کره زمین.');
            }}
          />
        ) : null}

        {!isReady && !errorText ? (
          <View style={styles.loadingOverlay} pointerEvents="none">
            <View style={styles.loadingSphere}>
              <ActivityIndicator size="large" color={COLORS.neonBlue} />
              <Text style={styles.loadingText}>در حال آماده‌سازی کره زمین...</Text>
            </View>
          </View>
        ) : null}

        {errorText ? (
          <View style={styles.errorOverlay}>
            <Text style={styles.errorText}>{errorText}</Text>
            <Pressable style={styles.retryBtn} onPress={handleManualRetry}>
              <Text style={styles.retryBtnText}>{FA.common.retry}</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    );
  })
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingSphere: {
    width: 196,
    height: 196,
    borderRadius: 98,
    backgroundColor: 'rgba(13, 23, 41, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  loadingText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  errorText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  retryBtn: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
  },
  retryBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
});
