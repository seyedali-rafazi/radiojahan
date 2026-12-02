import { I18nManager, Platform, TextStyle, ViewStyle } from 'react-native';

/**
 * Deterministic Persian RTL layout primitives powered by Yoga `direction: 'rtl'`.
 *
 * Unlike calling `I18nManager.forceRTL(true)` at runtime (which causes React Native
 * Fabric's live layout constraints to desync from the startup-snapshotted
 * `I18nManager.isRTL` constant and double-flip rows/text back to LTR), applying
 * `direction: 'rtl'` on root containers is idempotent across:
 * - English & Persian device locales
 * - First cold launch & subsequent launches
 * - Android, iOS, and Web
 */
export const RTL_CONTAINER_STYLE: ViewStyle = {
  direction: 'rtl',
};

export const LTR_CONTAINER_STYLE: ViewStyle = {
  direction: 'ltr',
};

/**
 * Inside `direction: 'rtl'`, `flexDirection: 'row'` always flows Right → Left
 * (first child on the right edge, last child on the left edge).
 */
export const rtlRowDirection = (): 'row' => 'row';

/**
 * Inside `direction: 'rtl'`, `textAlign: 'auto'` + `writingDirection: 'rtl'` aligns
 * both Persian and Latin text cleanly to the right edge on Android Fabric, iOS, and Web.
 */
export const rtlTextStyle = (): TextStyle => ({
  textAlign: 'auto',
  writingDirection: 'rtl',
});

/**
 * Android's ReactEditText maps `'right'` to physical Gravity.RIGHT regardless of
 * I18nManager.isRTL, while iOS mirrors `'right'` when I18nManager.isRTL is true.
 */
export const rtlInputTextStyle = (): TextStyle => ({
  textAlign: Platform.OS === 'ios' && I18nManager.isRTL ? 'left' : 'right',
  writingDirection: 'rtl',
});

/**
 * Ionicons glyphs do not auto-mirror under RTL.
 * In Persian RTL:
 * - Back sits on the right edge and always points right (`chevron-forward`).
 * - Forward sits on the left edge and always points left (`chevron-back`).
 */
export const rtlBackIcon = (): 'chevron-forward' => 'chevron-forward';

export const rtlForwardIcon = (): 'chevron-back' => 'chevron-back';
