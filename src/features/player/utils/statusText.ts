import { FA } from '@/localization/fa';
import { PlaybackState } from '@/types/radio';

export function getPlaybackStatusText(
  state: PlaybackState,
  errorMessage?: string | null
): string {
  switch (state) {
    case 'connecting':
      return FA.player.statusConnecting;
    case 'buffering':
      return FA.player.statusBuffering;
    case 'playing':
      return FA.player.statusPlaying;
    case 'paused':
      return FA.player.statusPaused;
    case 'stopped':
      return FA.player.statusStopped;
    case 'error':
      return errorMessage || FA.player.statusError;
    default:
      return FA.player.statusStopped;
  }
}
