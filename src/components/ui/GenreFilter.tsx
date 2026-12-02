import React from 'react';
import { FlatList, Pressable, StyleSheet, Text } from 'react-native';
import { COLORS, FONTS, RADIUS, SPACING } from '@/constants/theme';
import { GENRE_CATEGORIES, GenreCategoryId } from '@/localization/fa';
import { isNativeRTL } from '@/utils/rtl';

interface GenreFilterProps {
  selected: GenreCategoryId;
  onSelect: (category: GenreCategoryId) => void;
}

export const GenreFilter: React.FC<GenreFilterProps> = React.memo(function GenreFilter({
  selected,
  onSelect,
}) {
  const nativeRtl = isNativeRTL();

  return (
    <FlatList
      data={GENRE_CATEGORIES}
      keyExtractor={(item) => item.id}
      horizontal
      inverted={!nativeRtl}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
      style={styles.scroll}
      renderItem={({ item: cat }) => {
        const active = cat.id === selected;
        return (
          <Pressable
            onPress={() => onSelect(cat.id)}
            style={({ pressed }) => [
              styles.chip,
              active && styles.chipActive,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{cat.label}</Text>
          </Pressable>
        );
      }}
    />
  );
});

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.xs,
    paddingVertical: SPACING.xs,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.neonBlue,
  },
  label: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  labelActive: {
    fontFamily: FONTS.bold,
    color: COLORS.textPrimary,
  },
  pressed: {
    opacity: 0.85,
  },
});
