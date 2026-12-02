import { I18nManager } from 'react-native';

/**
 * Ensures proper Persian RTL visual direction even on first cold launch
 * before native I18nManager.forceRTL(true) takes effect across a reload.
 */
export const isNativeRTL = () => I18nManager.isRTL;

export const rtlRowDirection = (): 'row' | 'row-reverse' =>
  I18nManager.isRTL ? 'row' : 'row-reverse';

export const rtlTextAlign = (): 'left' | 'right' =>
  I18nManager.isRTL ? 'left' : 'right';

/**
 * Ionicons glyphs do not auto-mirror under I18nManager.isRTL.
 * In Persian RTL:
 * - Back sits on the right edge and always points right (`chevron-forward`).
 * - Forward sits on the left edge and always points left (`chevron-back`).
 */
export const rtlBackIcon = (): 'chevron-forward' => 'chevron-forward';

export const rtlForwardIcon = (): 'chevron-back' => 'chevron-back';
