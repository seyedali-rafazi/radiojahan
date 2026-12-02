import { Platform } from 'react-native';
import {
  AudioMetadata,
  AudioPlaylist,
  AudioPlaylistStatus,
  createAudioPlaylist,
  requestNotificationPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import { getCountryByCode } from '@/features/countries/data/countries';
import { FA } from '@/localization/fa';
import { fetchStationByUuid, reportStationClick } from '@/services/api/radioBrowser';
import { AppSettings, PlaybackState, RadioStation } from '@/types/radio';

type StateListener = (state: {
  playbackState: PlaybackState;
  errorMessage: string | null;
  refreshedStation?: RadioStation;
  activeStation?: RadioStation;
}) => void;

type TickListener = () => void;

type PlaylistStatusWithError = AudioPlaylistStatus & {
  error?: string | { message?: string; code?: number } | null;
};

const CONNECT_TIMEOUT_MS = 18000;
const STALE_PAUSE_MS = 12000;
const MAX_PLAYLIST_WINDOW = 60;
const MAX_FORWARD_NEIGHBORS = 35;

function getStreamUrl(station: RadioStation): string {
  return (station.url_resolved || station.url || '').trim();
}

/**
 * Builds a bounded native ExoPlayer/AVQueuePlayer playlist rotated so `target`
 * is at index 0. That way `prepare()` immediately connects to the chosen station
 * without wasting bandwidth on index 0, while Next and Previous (with loop='all')
 * traverse the exact same forward/backward station order.
 */
function buildPlaylistWindow(target: RadioStation, queue: RadioStation[]): RadioStation[] {
  const seen = new Set<string>();
  const valid: RadioStation[] = [];

  for (const st of queue) {
    if (!seen.has(st.stationuuid) && getStreamUrl(st).length > 0) {
      seen.add(st.stationuuid);
      valid.push(st);
    }
  }

  if (!seen.has(target.stationuuid) && getStreamUrl(target).length > 0) {
    valid.unshift(target);
  }

  const targetIdx = valid.findIndex((s) => s.stationuuid === target.stationuuid);
  if (targetIdx < 0) {
    return getStreamUrl(target).length > 0 ? [target] : [];
  }

  const rotated = [...valid.slice(targetIdx), ...valid.slice(0, targetIdx)];
  if (rotated.length <= MAX_PLAYLIST_WINDOW) {
    return rotated;
  }

  const forwardCount = Math.min(MAX_FORWARD_NEIGHBORS, rotated.length - 1);
  const backwardCount = Math.min(
    MAX_PLAYLIST_WINDOW - 1 - forwardCount,
    rotated.length - 1 - forwardCount
  );

  return [
    rotated[0],
    ...rotated.slice(1, 1 + forwardCount),
    ...rotated.slice(rotated.length - backwardCount),
  ];
}

function buildQueueSignature(queue: RadioStation[]): string {
  return queue.map((s) => `${s.stationuuid}:${getStreamUrl(s)}`).join('|');
}

class LiveRadioAudioEngine {
  private playlist: AudioPlaylist | null = null;
  private statusSub: { remove: () => void } | null = null;
  private trackChangedSub: { remove: () => void } | null = null;
  private currentStation: RadioStation | null = null;
  private sourceQueue: RadioStation[] = [];
  private playlistStations: RadioStation[] = [];
  private queueSignature = '';
  private currentIndex = 0;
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
  private hasNativeError = false;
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
    if (this.playlist) {
      try {
        this.playlist.muted = muted;
      } catch {
        // ignore
      }
    }
  }

  setVolume(volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.volume = clamped;
    if (this.playlist) {
      try {
        this.playlist.volume = clamped;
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
        interruptionMode: 'doNotMixPersistent',
        allowsRecording: false,
        shouldRouteThroughEarpiece: false,
      });
      this.audioModeConfigured = true;
    } catch {
      // Some web/simulator contexts may restrict audio mode changes
    }
  }

  private buildStationMetadata(station: RadioStation): AudioMetadata {
    const countryFa =
      getCountryByCode(station.countrycode)?.nameFa || station.country || FA.appName;
    return {
      title: station.name,
      artist: countryFa,
      albumTitle: FA.appName,
      artworkUrl: station.favicon || undefined,
    };
  }

  private updateLockScreenForStation(playlist: AudioPlaylist, station: RadioStation) {
    try {
      playlist.updateLockScreenMetadata(this.buildStationMetadata(station));
    } catch {
      // Ignore on unsupported runtimes
    }
  }

  private emit(
    playbackState: PlaybackState,
    errorMessage: string | null = null,
    refreshedStation?: RadioStation,
    activeStation?: RadioStation
  ) {
    this.listener?.({ playbackState, errorMessage, refreshedStation, activeStation });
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

  private startConnectTimeout(playlist: AudioPlaylist, requestId: number) {
    if (this.connectTimer) {
      clearTimeout(this.connectTimer);
    }
    this.connectTimer = setTimeout(() => {
      if (
        requestId === this.playRequestId &&
        this.playlist === playlist &&
        !playlist.playing &&
        !this.isStopped &&
        !this.isPausedByUser
      ) {
        this.handleStreamFailure('زمان اتصال به ایستگاه به پایان رسید.');
      }
    }, CONNECT_TIMEOUT_MS);
  }

  private disposePlaylist() {
    this.clearTimers();
    this.hasStartedPlaying = false;
    this.hasNativeError = false;
    this.queueSignature = '';
    this.playlistStations = [];
    this.currentIndex = 0;

    if (this.statusSub) {
      try {
        this.statusSub.remove();
      } catch {
        // ignore
      }
      this.statusSub = null;
    }
    if (this.trackChangedSub) {
      try {
        this.trackChangedSub.remove();
      } catch {
        // ignore
      }
      this.trackChangedSub = null;
    }
    if (this.playlist) {
      const target = this.playlist;
      this.playlist = null;
      try {
        target.clearLockScreenControls();
      } catch {
        // ignore
      }
      try {
        target.pause();
      } catch {
        // ignore
      }
      try {
        target.clear();
      } catch {
        // ignore
      }
      try {
        target.destroy();
      } catch {
        // ignore
      }
      try {
        target.release();
      } catch {
        // ignore
      }
    }
  }

  async playStation(
    station: RadioStation,
    queue?: RadioStation[],
    isReconnect = false,
    forceRebuild = false
  ): Promise<void> {
    const effectiveQueue = queue && queue.length > 0 ? queue : this.sourceQueue.length > 0 ? this.sourceQueue : [station];
    const nextSignature = buildQueueSignature(effectiveQueue);

    // Fast-path: if the target station is already loaded in our active native MediaSession playlist,
    // skip directly in-place without tearing down the notification or dropping Bluetooth AVRCP focus.
    if (
      !isReconnect &&
      !forceRebuild &&
      this.playlist &&
      !this.hasNativeError &&
      this.queueSignature === nextSignature
    ) {
      const existingIdx = this.playlistStations.findIndex(
        (s) => s.stationuuid === station.stationuuid
      );
      if (existingIdx >= 0) {
        const requestId = ++this.playRequestId;
        this.isStopped = false;
        this.isPausedByUser = false;
        this.pausedAt = 0;
        this.reconnectAttempts = 0;
        this.hasTriedUrlRefresh = false;
        this.hasStartedPlaying = false;
        this.currentIndex = existingIdx;
        this.currentStation = station;
        this.clearTimers();

        this.emit('connecting', null, undefined, station);
        this.updateLockScreenForStation(this.playlist, station);
        this.startConnectTimeout(this.playlist, requestId);

        try {
          this.playlist.skipTo(existingIdx);
          this.playlist.play();
          reportStationClick(station.stationuuid).catch(() => {});
          return;
        } catch {
          // Fall through to full rebuild if skipTo failed
        }
      }
    }

    const requestId = ++this.playRequestId;
    this.isStopped = false;
    this.isPausedByUser = false;
    this.pausedAt = 0;

    if (!isReconnect) {
      this.reconnectAttempts = 0;
      this.hasTriedUrlRefresh = false;
    }
    this.currentStation = station;
    this.sourceQueue = effectiveQueue;

    // Stop and release any previous playlist cleanly
    this.disposePlaylist();
    this.emit('connecting', null);

    await Promise.all([
      this.configureAudioMode(),
      this.ensureAndroidNotificationPermission(),
    ]);

    // Bail out if another playStation(), pause(), or stop() superseded this call during await
    if (requestId !== this.playRequestId || this.isStopped) {
      return;
    }

    const streamUrl = getStreamUrl(station);
    if (!streamUrl) {
      this.emit('error', 'نشانی پخش این ایستگاه معتبر نیست.');
      return;
    }

    const playlistStations = buildPlaylistWindow(station, effectiveQueue);
    if (playlistStations.length === 0) {
      this.emit('error', 'نشانی پخش این ایستگاه معتبر نیست.');
      return;
    }

    try {
      const sources = playlistStations.map((st) => ({
        uri: getStreamUrl(st),
        name: st.name,
      }));

      const playlist = createAudioPlaylist({
        sources,
        loop: 'all',
        updateInterval: 400,
      });

      // Re-check request token before claiming ownership
      if (requestId !== this.playRequestId || this.isStopped) {
        try {
          playlist.pause();
          playlist.clear();
          playlist.destroy();
          playlist.release();
        } catch {
          // ignore
        }
        return;
      }

      playlist.muted = this.muted;
      playlist.volume = this.volume;

      this.playlist = playlist;
      this.playlistStations = playlistStations;
      this.queueSignature = nextSignature;
      this.currentIndex = 0;
      this.hasNativeError = false;

      const canSkipTracks = playlistStations.length > 1;

      // Register OS lock screen, live notification, Bluetooth & Car MediaSession controls
      try {
        playlist.setActiveForLockScreen(
          true,
          this.buildStationMetadata(station),
          {
            isLiveStream: true,
            showSeekForward: false,
            showSeekBackward: false,
            showNextTrack: canSkipTracks,
            showPreviousTrack: canSkipTracks,
          }
        );
      } catch {
        // Lock screen controls may not be supported on all environments
      }

      this.startConnectTimeout(playlist, requestId);

      this.statusSub = playlist.addListener(
        'playlistStatusUpdate',
        (status: AudioPlaylistStatus) => {
          if (requestId !== this.playRequestId || this.playlist !== playlist) return;
          this.onStatusUpdate(status as PlaylistStatusWithError);
        }
      );

      this.trackChangedSub = playlist.addListener('trackChanged', ({ currentIndex }) => {
        if (requestId !== this.playRequestId || this.playlist !== playlist) return;
        this.onTrackChanged(playlist, requestId, currentIndex);
      });

      playlist.play();

      if (!isReconnect) {
        reportStationClick(station.stationuuid).catch(() => {});
      }
    } catch {
      if (requestId === this.playRequestId) {
        this.handleStreamFailure('اتصال به جریان زنده این ایستگاه برقرار نشد.');
      }
    }
  }

  /**
   * Advances to the next station using the native MediaSession playlist when available.
   */
  async playNext(): Promise<boolean> {
    if (!this.playlist || this.playlistStations.length <= 1) {
      return false;
    }

    const nextIdx = (this.currentIndex + 1) % this.playlistStations.length;
    const nextStation = this.playlistStations[nextIdx];
    if (!nextStation) return false;

    if (this.hasNativeError) {
      await this.playStation(nextStation, this.sourceQueue, false, true);
      return true;
    }

    try {
      this.isStopped = false;
      this.isPausedByUser = false;
      this.pausedAt = 0;
      this.playlist.next();
      if (!this.playlist.playing) {
        this.playlist.play();
      }
      return true;
    } catch {
      await this.playStation(nextStation, this.sourceQueue, false, true);
      return true;
    }
  }

  /**
   * Returns to the previous station using the native MediaSession playlist when available.
   */
  async playPrevious(): Promise<boolean> {
    if (!this.playlist || this.playlistStations.length <= 1) {
      return false;
    }

    const prevIdx =
      (this.currentIndex - 1 + this.playlistStations.length) % this.playlistStations.length;
    const prevStation = this.playlistStations[prevIdx];
    if (!prevStation) return false;

    if (this.hasNativeError) {
      await this.playStation(prevStation, this.sourceQueue, false, true);
      return true;
    }

    try {
      this.isStopped = false;
      this.isPausedByUser = false;
      this.pausedAt = 0;
      this.playlist.previous();
      if (!this.playlist.playing) {
        this.playlist.play();
      }
      return true;
    } catch {
      await this.playStation(prevStation, this.sourceQueue, false, true);
      return true;
    }
  }

  private onTrackChanged(playlist: AudioPlaylist, requestId: number, currentIndex: number) {
    if (this.isStopped) return;

    const nextStation = this.playlistStations[currentIndex];
    if (!nextStation) return;

    const isActualChange =
      currentIndex !== this.currentIndex ||
      nextStation.stationuuid !== this.currentStation?.stationuuid;

    this.currentIndex = currentIndex;
    this.currentStation = nextStation;
    this.reconnectAttempts = 0;
    this.hasTriedUrlRefresh = false;
    this.hasStartedPlaying = false;
    this.isPausedByUser = false;
    this.pausedAt = 0;
    this.clearTimers();

    // If ExoPlayer was stuck in STATE_IDLE after a previous stream error, rebuild cleanly on the newly chosen station
    if (this.hasNativeError) {
      this.hasNativeError = false;
      void this.playStation(nextStation, this.sourceQueue, false, true);
      return;
    }

    this.updateLockScreenForStation(playlist, nextStation);
    this.emit('connecting', null, undefined, nextStation);
    this.startConnectTimeout(playlist, requestId);

    // If user triggered Next/Previous from Bluetooth/Car/Lock screen while paused, start playing immediately
    if (!playlist.playing) {
      try {
        playlist.play();
      } catch {
        // ignore
      }
    }

    if (isActualChange) {
      reportStationClick(nextStation.stationuuid).catch(() => {});
    }
  }

  private onStatusUpdate(status: PlaylistStatusWithError) {
    // Allow background-safe sleep timer check on every native playback tick
    this.tickListener?.();

    if (this.isStopped) return;

    // Sync active index if a background hardware skip occurred before trackChanged arrived
    if (
      typeof status.currentIndex === 'number' &&
      status.currentIndex !== this.currentIndex &&
      this.playlist &&
      this.playlistStations[status.currentIndex]
    ) {
      this.onTrackChanged(this.playlist, this.playRequestId, status.currentIndex);
    }

    if (status.error) {
      this.hasNativeError = true;
      if (!this.isPausedByUser) {
        this.handleStreamFailure(
          'خطا در پخش این ایستگاه رادیویی. ممکن است سرور ایستگاه موقتاً در دسترس نباشد.'
        );
      }
      return;
    }

    if (status.playing) {
      this.isPausedByUser = false;
      this.pausedAt = 0;
      this.hasStartedPlaying = true;
      this.hasNativeError = false;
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

    this.hasNativeError = true;
    // Keep the MediaSession playlist alive when multiple stations exist so the user
    // can still press Next/Previous on Bluetooth headphones, car controls, or lock screen
    // to skip past a temporarily dead station without unlocking the phone.
    if (this.playlist && this.playlistStations.length > 1) {
      try {
        this.playlist.pause();
      } catch {
        // ignore
      }
    } else {
      this.disposePlaylist();
    }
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
        this.sourceQueue = this.sourceQueue.map((s) =>
          s.stationuuid === refreshed.stationuuid ? refreshed : s
        );
        this.emit('connecting', null, refreshed);
      }
    }
    await this.playStation(target, this.sourceQueue, true, true);
  }

  pause() {
    this.isPausedByUser = true;
    this.pausedAt = Date.now();
    this.clearTimers();
    if (this.playlist) {
      try {
        this.playlist.pause();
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
    if (
      this.playlist &&
      !this.hasNativeError &&
      this.playlist.isLoaded &&
      pausedDuration <= STALE_PAUSE_MS
    ) {
      this.isStopped = false;
      this.isPausedByUser = false;
      this.pausedAt = 0;
      this.emit('buffering', null);
      this.startConnectTimeout(this.playlist, this.playRequestId);
      try {
        this.playlist.play();
        return;
      } catch {
        // Fallback to clean reconnect
      }
    }
    await this.playStation(this.currentStation, this.sourceQueue, false, true);
  }

  stop() {
    this.playRequestId += 1;
    this.isStopped = true;
    this.isPausedByUser = false;
    this.pausedAt = 0;
    this.disposePlaylist();
    this.emit('stopped', null);
  }

  async reconnect() {
    if (!this.currentStation) return;
    await this.playStation(this.currentStation, this.sourceQueue, false, true);
  }
}

export const audioEngine = new LiveRadioAudioEngine();
