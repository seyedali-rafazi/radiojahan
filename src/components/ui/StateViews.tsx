import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING } from '@/constants/theme';
import { FA } from '@/localization/fa';

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'radio-outline',
  title,
  subtitle,
  actionLabel,
  onAction,
}) => (
  <View style={styles.centerBox}>
    <View style={styles.iconCircle}>
      <Ionicons name={icon} size={30} color={COLORS.neonBlue} />
    </View>
    <Text style={styles.title}>{title}</Text>
    {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    {actionLabel && onAction ? (
      <Pressable
        onPress={onAction}
        style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
      >
        <Text style={styles.primaryBtnText}>{actionLabel}</Text>
      </Pressable>
    ) : null}
  </View>
);

interface LoadingStateProps {
  message?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = FA.country.loadingStations,
}) => (
  <View style={styles.centerBox}>
    <ActivityIndicator size="large" color={COLORS.neonBlue} />
    <Text style={styles.subtitle}>{message}</Text>
  </View>
);

interface ErrorStateProps {
  title?: string;
  subtitle?: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = FA.country.errorTitle,
  subtitle = FA.country.errorSubtitle,
  onRetry,
}) => (
  <View style={styles.centerBox}>
    <View style={[styles.iconCircle, styles.errorCircle]}>
      <Ionicons name="cloud-offline-outline" size={30} color={COLORS.warning} />
    </View>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.subtitle}>{subtitle}</Text>
    {onRetry ? (
      <Pressable
        onPress={onRetry}
        style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
      >
        <Ionicons name="refresh" size={16} color={COLORS.textPrimary} />
        <Text style={styles.primaryBtnText}>{FA.common.retry}</Text>
      </Pressable>
    ) : null}
  </View>
);

export const OfflineBanner: React.FC = () => (
  <View style={styles.offlineBanner}>
    <Ionicons name="cloud-offline" size={14} color={COLORS.warning} />
    <Text style={styles.offlineText}>{FA.common.offlineBanner}</Text>
  </View>
);

const styles = StyleSheet.create({
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.xxl,
    gap: SPACING.sm,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(22, 139, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  errorCircle: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderColor: 'rgba(245, 158, 11, 0.38)',
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 300,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
  },
  primaryBtnText: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.98 }],
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    paddingVertical: 7,
    paddingHorizontal: SPACING.md,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(245, 158, 11, 0.28)',
  },
  offlineText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: '#FDE68A',
  },
});
