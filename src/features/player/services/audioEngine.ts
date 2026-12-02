import { Platform } from 'react-native';
import {
  createAudioPlayer,
  requestNotificationPermissionsAsync,
  setAudioModeAsync,
  AudioPlayer,
  AudioStatus,
} from 'expo-audio';
import { getCountryByCode } from '@/features/countries/data/countries';
import { FA } from '@/localization/fa';
import { fetchStationByUuid, reportStationClick } from '@/services/api/radioBrowser';
import { AppSettings, PlaybackState, RadioStation } from '@/types/radio';

type StateListener = (state: {
  playbackState: PlaybackState;
  errorMessage: string | null;
  refreshedStation?: RadioStation;
}) => void;

type TickListener = () => void;

const CONNECT_TIMEOUT_MS = 18000;
const STALE_PAUSE_MS = 12000;

class LiveRadioAudioEngine {
  private player: AudioPlayer | null = null;
  private statusSub: { remove: () => void } | null = null;
  private currentStation: RadioStation | null = null;
  private connectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 2;
  private playRequestId = 0;
  private isStopped = false;
  private isPausedByUser = false;
  private pausedAt = 0;
  private hasStartedPlaying = false;
  private hasTriedUrlRefresh = false;
  private muted = false;
  private volume = 1.0;
  private notificationPermissionRequested = false;
  private settings: AppSettings = {
    language: 'fa',
    themeVariant: 'deep_space',
    audioQuality: 'auto',
    backgroundPlayback: true,
    disconnectBehavior: 'auto_reconnect',
  };
  private listener: StateListener | null = null;
  private tickListener: TickListener | null = null;
  private audioModeConfigured = false;

  setListener(listener: StateListener | null) {
    this.listener = listener;
  }

  setTickListener(listener: TickListener | null) {
    this.tickListener = listener;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.player) {
      try {
        this.player.muted = muted;
      } catch {
        // ignore
      }
    }
  }

  setVolume(volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.volume = clamped;
    if (this.player) {
      try {
        this.player.volume = clamped;
      } catch {
        // ignore
      }
    }
  }

  async updateSettings(next: AppSettings) {
    const bgChanged = next.backgroundPlayback !== this.settings.backgroundPlayback;
    this.settings = next;
    if (bgChanged || !this.audioModeConfigured) {
      await this.configureAudioMode();
    }
  }

  private async ensureAndroidNotificationPermission() {
    if (
      Platform.OS !== 'android' ||
      !this.settings.backgroundPlayback ||
      this.notificationPermissionRequested
    ) {
      return;
    }
    this.notificationPermissionRequested = true;
    try {
      await requestNotificationPermissionsAsync();
    } catch {
      // Non-critical if unavailable or denied
    }
  }

  private async configureAudioMode() {
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: this.settings.backgroundPlayback,
        interruptionMode: 'doNotMix',
        allowsRecording: false,
        shouldRouteThroughEarpiece: false,
      });
      this.audioModeConfigured = true;
    } catch {
      // Some web/simulator contexts may restrict audio mode changes
    }
  }

  private emit(
    playbackState: PlaybackState,
    errorMessage: string | null = null,
    refreshedStation?: RadioStation
  ) {
    this.listener?.({ playbackState, errorMessage, refreshedStation });
  }

  private clearTimers() {
    if (this.connectTimer) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private startConnectTimeout(player: AudioPlayer, requestId: number) {
    if (this.connectTimer) {
      clearTimeout(this.connectTimer);
    }
    this.connectTimer = setTimeout(() => {
      if (
        requestId === this.playRequestId &&
        this.player === player &&
        !player.playing &&
        !this.isStopped &&
        !this.isPausedByUser
      ) {
        this.handleStreamFailure('زمان اتصال به ایستگاه به پایان رسید.');
      }
    }, CONNECT_TIMEOUT_MS);
  }

  private disposePlayer() {
    this.clearTimers();
    this.hasStartedPlaying = false;
    if (this.statusSub) {
      try {
        this.statusSub.remove();
      } catch {
        // ignore
      }
      this.statusSub = null;
    }
    if (this.player) {
      try {
        this.player.clearLockScreenControls();
      } catch {
        // ignore
      }
      try {
        this.player.pause();
      } catch {
        // ignore
      }
      try {
        this.player.remove();
      } catch {
        // ignore
      }
      this.player = null;
    }
  }

  async playStation(station: RadioStation, isReconnect = false): Promise<void> {
    const requestId = ++this.playRequestId;
    this.isStopped = false;
    this.isPausedByUser = false;
    this.pausedAt = 0;

    if (!isReconnect) {
      this.reconnectAttempts = 0;
      this.hasTriedUrlRefresh = false;
    }
    this.currentStation = station;

    // Always stop and release any previous stream first (only one radio stream at a time)
    this.disposePlayer();
    this.emit('connecting', null);

    await Promise.all([
      this.configureAudioMode(),
      this.ensureAndroidNotificationPermission(),
    ]);

    // Bail out if another playStation(), pause(), or stop() superseded this call during await
    if (requestId !== this.playRequestId || this.isStopped) {
      return;
    }

    const streamUrl = (station.url_resolved || station.url || '').trim();
    if (!streamUrl) {
      this.emit('error', 'نشانی پخش این ایستگاه معتبر نیست.');
      return;
    }

    try {
      const player = createAudioPlayer(
        {
          uri: streamUrl,
          name: station.name,
        },
        {
          updateInterval: 400,
          keepAudioSessionActive: this.settings.backgroundPlayback,
        }
      );

      // Re-check request token before claiming ownership
      if (requestId !== this.playRequestId || this.isStopped) {
        try {
          player.remove();
        } catch {
          // ignore
        }
        return;
      }

      player.muted = this.muted;
      player.volume = this.volume;
      this.player = player;

      // Register OS lock screen & notification controls (also required on Android for background playback)
      const countryFa =
        getCountryByCode(station.countrycode)?.nameFa || station.country || FA.appName;
      try {
        player.setActiveForLockScreen(
          true,
          {
            title: station.name,
            artist: countryFa,
            albumTitle: FA.appName,
            artworkUrl: station.favicon || undefined,
          },
          {
            isLiveStream: true,
            showSeekForward: false,
            showSeekBackward: false,
            showNextTrack: false,
            showPreviousTrack: false,
          }
        );
      } catch {
        // Lock screen controls may not be supported on all environments (e.g. web)
      }

      this.startConnectTimeout(player, requestId);

      this.statusSub = player.addListener('playbackStatusUpdate', (status: AudioStatus) => {
        if (requestId !== this.playRequestId || this.player !== player) return;
        this.onStatusUpdate(status);
      });

      player.play();

      if (!isReconnect) {
        reportStationClick(station.stationuuid).catch(() => {});
      }
    } catch {
      if (requestId === this.playRequestId) {
        this.handleStreamFailure('اتصال به جریان زنده این ایستگاه برقرار نشد.');
      }
    }
  }

  private onStatusUpdate(status: AudioStatus) {
    // Allow background-safe sleep timer check on every native playback tick
    this.tickListener?.();

    if (this.isStopped) return;

    if (status.error) {
      if (!this.isPausedByUser) {
        this.handleStreamFailure(
          'خطا در پخش این ایستگاه رادیویی. ممکن است سرور ایستگاه موقتاً در دسترس نباشد.'
        );
      }
      return;
    }

    if (status.playing) {
      // Handles both normal playback start and OS lock-screen resume after pause
      this.isPausedByUser = false;
      this.pausedAt = 0;
      this.hasStartedPlaying = true;
      if (this.connectTimer) {
        clearTimeout(this.connectTimer);
        this.connectTimer = null;
      }
      this.reconnectAttempts = 0;
      if (status.isBuffering) {
        this.emit('buffering', null);
      } else {
        this.emit('playing', null);
      }
      return;
    }

    if (this.isPausedByUser) {
      return;
    }

    if (status.isBuffering) {
      this.emit('buffering', null);
      return;
    }

    // If a live stream abruptly ends without user pausing
    if (status.didJustFinish) {
      this.handleStreamFailure('ارتباط با جریان زنده قطع شد.');
      return;
    }

    // External pause (OS lock screen pause, Bluetooth/headphone disconnect, phone call interruption)
    if (this.hasStartedPlaying && status.isLoaded && !status.playing) {
      this.isPausedByUser = true;
      this.pausedAt = Date.now();
      this.clearTimers();
      this.emit('paused', null);
    }
  }

  private handleStreamFailure(message: string) {
    if (this.isStopped || this.isPausedByUser) return;
    this.clearTimers();

    const stationToRetry = this.currentStation;
    const requestId = this.playRequestId;

    if (
      this.settings.disconnectBehavior === 'auto_reconnect' &&
      stationToRetry &&
      this.reconnectAttempts < this.maxReconnectAttempts
    ) {
      this.reconnectAttempts += 1;
      this.emit('connecting', null);

      this.reconnectTimer = setTimeout(() => {
        if (
          requestId !== this.playRequestId ||
          this.isStopped ||
          this.currentStation?.stationuuid !== stationToRetry.stationuuid
        ) {
          return;
        }
        void this.retryWithFreshUrlFallback(stationToRetry);
      }, 1800);
      return;
    }

    this.disposePlayer();
    this.emit('error', message);
  }

  /**
   * On the final retry attempt, queries Radio Browser by UUID in case a saved favorite/recent
   * station changed its stream URL since it was stored locally.
   */
  private async retryWithFreshUrlFallback(station: RadioStation) {
    let target = station;
    if (!this.hasTriedUrlRefresh && this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.hasTriedUrlRefresh = true;
      const refreshed = await fetchStationByUuid(station.stationuuid);
      if (refreshed && refreshed.url_resolved && refreshed.url_resolved !== station.url_resolved) {
        target = refreshed;
        this.currentStation = refreshed;
        this.emit('connecting', null, refreshed);
      }
    }
    await this.playStation(target, true);
  }

  pause() {
    this.isPausedByUser = true;
    this.pausedAt = Date.now();
    this.clearTimers();
    if (this.player) {
      try {
        this.player.pause();
      } catch {
        // ignore
      }
    }
    this.emit('paused', null);
  }

  async resume() {
    if (!this.currentStation) return;

    const pausedDuration = this.pausedAt > 0 ? Date.now() - this.pausedAt : STALE_PAUSE_MS + 1;
    // Reconnect cleanly after longer pauses so live streams resume at the fresh live edge
    if (this.player && this.player.isLoaded && pausedDuration <= STALE_PAUSE_MS) {
      this.isStopped = false;
      this.isPausedByUser = false;
      this.pausedAt = 0;
      this.emit('buffering', null);
      this.startConnectTimeout(this.player, this.playRequestId);
      try {
        this.player.play();
        return;
      } catch {
        // Fallback to clean reconnect
      }
    }
    await this.playStation(this.currentStation, false);
  }

  stop() {
    this.playRequestId += 1;
    this.isStopped = true;
    this.isPausedByUser = false;
    this.pausedAt = 0;
    this.disposePlayer();
    this.emit('stopped', null);
  }

  async reconnect() {
    if (!this.currentStation) return;
    await this.playStation(this.currentStation, false);
  }
}

export const audioEngine = new LiveRadioAudioEngine();
