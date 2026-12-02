import type { ThemeVariant } from '@/types/radio';

export const COLORS = {
  background: '#050914',
  backgroundSecondary: '#080F1D',
  surface: '#0D1729',
  surfaceElevated: '#13213A',
  glass: 'rgba(15, 30, 52, 0.88)',
  glassSoft: 'rgba(13, 23, 41, 0.76)',
  glassStrong: 'rgba(10, 20, 38, 0.94)',
  primary: '#168BFF',
  neonBlue: '#27C8FF',
  cyan: '#22D3EE',
  secondaryAccent: '#6366F1',
  textPrimary: '#F8FAFC',
  textSecondary: '#A6B5CC',
  textMuted: '#71829D',
  border: '#253B59',
  borderSubtle: 'rgba(37, 59, 89, 0.55)',
  borderActive: 'rgba(39, 200, 255, 0.45)',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  heart: '#F43F5E',
  overlayDark: 'rgba(5, 9, 20, 0.65)',
} as const;

export interface ThemePalette {
  background: string;
  backgroundGradient: [string, string, string];
  topGlowColors: [string, string, string];
  glassBg: string;
  iosTintBg: string;
  border: string;
  borderActive: string;
  accent: string;
  playerOverlay: [string, string, string, string];
}

export const THEME_PALETTES: Record<ThemeVariant, ThemePalette> = {
  deep_space: {
    background: '#050914',
    backgroundGradient: ['#050914', '#080F1D', '#050914'],
    topGlowColors: ['rgba(22, 139, 255, 0.14)', 'rgba(39, 200, 255, 0.04)', 'rgba(5, 9, 20, 0)'],
    glassBg: 'rgba(15, 30, 52, 0.88)',
    iosTintBg: 'rgba(13, 25, 44, 0.72)',
    border: '#253B59',
    borderActive: 'rgba(39, 200, 255, 0.48)',
    accent: '#27C8FF',
    playerOverlay: ['rgba(5, 9, 20, 0.88)', 'rgba(8, 15, 29, 0.56)', 'rgba(5, 9, 20, 0.84)', '#050914'],
  },
  midnight: {
    background: '#0B1026',
    backgroundGradient: ['#0D1433', '#162252', '#090E22'],
    topGlowColors: ['rgba(99, 102, 241, 0.28)', 'rgba(56, 189, 248, 0.08)', 'rgba(11, 16, 38, 0)'],
    glassBg: 'rgba(23, 33, 74, 0.90)',
    iosTintBg: 'rgba(22, 31, 68, 0.76)',
    border: '#344785',
    borderActive: 'rgba(129, 140, 248, 0.65)',
    accent: '#818CF8',
    playerOverlay: ['rgba(11, 16, 38, 0.88)', 'rgba(22, 34, 82, 0.54)', 'rgba(11, 16, 38, 0.84)', '#0B1026'],
  },
};

export function getThemePalette(variant: ThemeVariant): ThemePalette {
  return THEME_PALETTES[variant] ?? THEME_PALETTES.deep_space;
}

export const FONTS = {
  regular: 'Vazirmatn-Regular',
  medium: 'Vazirmatn-Medium',
  semiBold: 'Vazirmatn-SemiBold',
  bold: 'Vazirmatn-Bold',
  extraBold: 'Vazirmatn-ExtraBold',
} as const;

export const SPACING = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const RADIUS = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

export const TYPOGRAPHY = {
  display: {
    fontFamily: FONTS.extraBold,
    fontSize: 30,
    lineHeight: 42,
    color: COLORS.textPrimary,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 22,
    lineHeight: 32,
    color: COLORS.textPrimary,
  },
  heading: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    lineHeight: 26,
    color: COLORS.textPrimary,
  },
  subheading: {
    fontFamily: FONTS.semiBold,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textPrimary,
  },
  body: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.textPrimary,
  },
  bodySecondary: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  caption: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  micro: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.textMuted,
  },
} as const;

export const SHADOWS = {
  glass: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.42,
    shadowRadius: 20,
    elevation: 10,
  },
  glowBlue: {
    shadowColor: '#168BFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 12,
  },
  subtle: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 5,
  },
} as const;

export const LAYOUT = {
  bottomNavHeight: 68,
  miniPlayerHeight: 66,
  maxContentWidth: 640,
} as const;
