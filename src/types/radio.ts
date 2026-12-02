export interface RadioStation {
  stationuuid: string;
  name: string;
  country: string;
  countrycode: string;
  language: string;
  tags: string;
  favicon: string;
  url: string;
  url_resolved: string;
  codec: string;
  bitrate: number;
  votes: number;
  lastcheckok: number;
  lastchecktime: string;
  homepage?: string;
}

export interface RecentStation extends RadioStation {
  lastPlayedAt: number;
}

export interface FavoriteStation extends RadioStation {
  savedAt: number;
}

export type PlaybackState =
  | 'idle'
  | 'connecting'
  | 'buffering'
  | 'playing'
  | 'paused'
  | 'stopped'
  | 'error';

export type AudioQualityPreference = 'auto' | 'high' | 'saver';
export type DisconnectBehavior = 'auto_reconnect' | 'stop';
export type ThemeVariant = 'deep_space' | 'midnight';

export interface AppSettings {
  language: 'fa';
  themeVariant: ThemeVariant;
  audioQuality: AudioQualityPreference;
  backgroundPlayback: boolean;
  disconnectBehavior: DisconnectBehavior;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  language: 'fa',
  themeVariant: 'deep_space',
  audioQuality: 'auto',
  backgroundPlayback: true,
  disconnectBehavior: 'auto_reconnect',
};

export type StationSortOption = 'votes' | 'bitrate' | 'name';
