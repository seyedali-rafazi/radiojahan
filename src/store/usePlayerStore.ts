import { AppState } from 'react-native';
import { create } from 'zustand';
import { audioEngine } from '@/features/player/services/audioEngine';
import { useAppStore } from '@/store/useAppStore';
import { PlaybackState, RadioStation } from '@/types/radio';

let sleepTimerHandle: ReturnType<typeof setTimeout> | null = null;

interface PlayerStoreState {
  currentStation: RadioStation | null;
  queue: RadioStation[];
  playbackState: PlaybackState;
  errorMessage: string | null;
  muted: boolean;
  volume: number;
  sleepTimerMinutes: number | null;
  sleepTimerEndsAt: number | null;

  playStation: (station: RadioStation, queue?: RadioStation[]) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  toggleMute: () => void;
  setVolume: (volume: number) => void;
  stop: () => void;
  reconnect: () => Promise<void>;
  playNext: () => Promise<void>;
  playPrevious: () => Promise<void>;
  setSleepTimer: (minutes: number | null) => void;
}

function buildEffectiveQueue(
  station: RadioStation,
  providedQueue: RadioStation[] | undefined,
  existingQueue: RadioStation[]
): RadioStation[] {
  const dedupe = (items: RadioStation[]) => {
    const seen = new Set<string>();
    const result: RadioStation[] = [];
    for (const item of items) {
      if (!seen.has(item.stationuuid)) {
        seen.add(item.stationuuid);
        result.push(item);
      }
    }
    return result;
  };

  let base: RadioStation[];
  if (providedQueue && providedQueue.length > 0) {
    base = providedQueue.some((s) => s.stationuuid === station.stationuuid)
      ? providedQueue
      : [station, ...providedQueue];
  } else if (existingQueue.some((s) => s.stationuuid === station.stationuuid)) {
    base = existingQueue;
  } else {
    base = [station, ...existingQueue.slice(0, 29)];
  }

  let list = dedupe(base);

  // If the current context only had 1 station, enrich with favorites/recent stations
  // so lock-screen, Bluetooth headset, and car steering wheel Next/Prev buttons stay usable.
  if (list.length <= 1) {
    const appState = useAppStore.getState();
    list = dedupe([
      ...list,
      ...appState.favorites,
      ...appState.recentStations,
    ]).slice(0, 30);
  }

  return list;
}

export const usePlayerStore = create<PlayerStoreState>((set, get) => {
  const checkSleepTimerExpired = () => {
    const { sleepTimerEndsAt } = get();
    if (sleepTimerEndsAt && Date.now() >= sleepTimerEndsAt) {
      get().stop();
    }
  };

  // Wire real engine status & hardware track-change events into Zustand
  audioEngine.setListener(({ playbackState, errorMessage, refreshedStation, activeStation }) => {
    if (activeStation) {
      const prevUuid = get().currentStation?.stationuuid;
      set({
        currentStation: activeStation,
        playbackState,
        errorMessage,
      });
      if (prevUuid !== activeStation.stationuuid) {
        useAppStore.getState().addRecentStation(activeStation).catch(() => {});
      }
      return;
    }

    if (refreshedStation) {
      set((state) => ({
        playbackState,
        errorMessage,
        currentStation:
          state.currentStation?.stationuuid === refreshedStation.stationuuid
            ? refreshedStation
            : state.currentStation,
        queue: state.queue.map((s) =>
          s.stationuuid === refreshedStation.stationuuid ? refreshedStation : s
        ),
      }));
      useAppStore.getState().updateSavedStation(refreshedStation).catch(() => {});
    } else {
      set({ playbackState, errorMessage });
    }
  });

  // Enforce sleep timer reliably on native audio ticks (works even when JS timers throttle in background)
  audioEngine.setTickListener(checkSleepTimerExpired);

  // Also check when app returns to foreground
  AppState.addEventListener('change', (nextState) => {
    if (nextState === 'active') {
      checkSleepTimerExpired();
    }
  });

  return {
    currentStation: null,
    queue: [],
    playbackState: 'idle',
    errorMessage: null,
    muted: false,
    volume: 1.0,
    sleepTimerMinutes: null,
    sleepTimerEndsAt: null,

    playStation: async (station, queue) => {
      const nextQueue = buildEffectiveQueue(station, queue, get().queue);

      set({
        currentStation: station,
        queue: nextQueue,
        playbackState: 'connecting',
        errorMessage: null,
      });

      // Record in SQLite recently played
      useAppStore.getState().addRecentStation(station).catch(() => {});

      await audioEngine.playStation(station, nextQueue);
    },

    togglePlayPause: async () => {
      const { currentStation, playbackState } = get();
      if (!currentStation) return;

      if (playbackState === 'playing' || playbackState === 'buffering' || playbackState === 'connecting') {
        audioEngine.pause();
      } else {
        await audioEngine.resume();
      }
    },

    toggleMute: () => {
      const nextMuted = !get().muted;
      audioEngine.setMuted(nextMuted);
      set({ muted: nextMuted });
    },

    setVolume: (volume) => {
      const clamped = Math.max(0, Math.min(1, volume));
      audioEngine.setVolume(clamped);
      if (clamped > 0 && get().muted) {
        audioEngine.setMuted(false);
        set({ volume: clamped, muted: false });
      } else {
        set({ volume: clamped });
      }
    },

    stop: () => {
      audioEngine.stop();
      if (sleepTimerHandle) {
        clearTimeout(sleepTimerHandle);
        sleepTimerHandle = null;
      }
      set({
        playbackState: 'stopped',
        errorMessage: null,
        sleepTimerMinutes: null,
        sleepTimerEndsAt: null,
      });
    },

    reconnect: async () => {
      const { currentStation } = get();
      if (!currentStation) return;
      set({ playbackState: 'connecting', errorMessage: null });
      await audioEngine.reconnect();
    },

    playNext: async () => {
      const { currentStation, queue } = get();
      if (!currentStation || queue.length <= 1) return;

      const handledNatively = await audioEngine.playNext();
      if (handledNatively) return;

      const idx = queue.findIndex((s) => s.stationuuid === currentStation.stationuuid);
      const nextIdx = idx >= 0 ? (idx + 1) % queue.length : 0;
      const nextStation = queue[nextIdx];
      if (nextStation) {
        await get().playStation(nextStation, queue);
      }
    },

    playPrevious: async () => {
      const { currentStation, queue } = get();
      if (!currentStation || queue.length <= 1) return;

      const handledNatively = await audioEngine.playPrevious();
      if (handledNatively) return;

      const idx = queue.findIndex((s) => s.stationuuid === currentStation.stationuuid);
      const prevIdx = idx >= 0 ? (idx - 1 + queue.length) % queue.length : 0;
      const prevStation = queue[prevIdx];
      if (prevStation) {
        await get().playStation(prevStation, queue);
      }
    },

    setSleepTimer: (minutes) => {
      if (sleepTimerHandle) {
        clearTimeout(sleepTimerHandle);
        sleepTimerHandle = null;
      }
      if (!minutes || minutes <= 0) {
        set({ sleepTimerMinutes: null, sleepTimerEndsAt: null });
        return;
      }
      const endsAt = Date.now() + minutes * 60 * 1000;
      set({ sleepTimerMinutes: minutes, sleepTimerEndsAt: endsAt });
      sleepTimerHandle = setTimeout(() => {
        checkSleepTimerExpired();
      }, minutes * 60 * 1000);
    },
  };
});
