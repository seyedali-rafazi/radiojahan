import React, { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS, FONTS, getThemePalette, RADIUS, SPACING } from '@/constants/theme';
import { CountryFlag } from '@/components/ui/CountryFlag';
import { CountrySearchBar } from '@/components/ui/CountrySearchBar';
import { EmptyState } from '@/components/ui/StateViews';
import {
  CountryItem,
  getCountryByCode,
  searchLocalCountries,
} from '@/features/countries/data/countries';
import { FA } from '@/localization/fa';
import { useAppStore } from '@/store/useAppStore';
import { formatPersianNumber } from '@/utils/persian';
import { RTL_CONTAINER_STYLE, rtlForwardIcon, rtlTextStyle } from '@/utils/rtl';

interface CountryPickerModalProps {
  visible: boolean;
  selectedCountryCode: string;
  countsMap?: Record<string, number>;
  onSelectCountry: (country: CountryItem) => void;
  onClose: () => void;
}

export const CountryPickerModal: React.FC<CountryPickerModalProps> = ({
  visible,
  selectedCountryCode,
  countsMap,
  onSelectCountry,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  const themeVariant = useAppStore((s) => s.settings.themeVariant);
  const recentCountrySearches = useAppStore((s) => s.recentCountrySearches);
  const palette = getThemePalette(themeVariant);

  const normalizedSelected = selectedCountryCode.toUpperCase();

  const countries = useMemo(() => searchLocalCountries(query, 80), [query]);

  const recentCountries = useMemo(
    () =>
      recentCountrySearches
        .map((code) => getCountryByCode(code))
        .filter((c): c is CountryItem => Boolean(c)),
    [recentCountrySearches]
  );

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  const handleChoose = (country: CountryItem) => {
    Haptics.selectionAsync().catch(() => {});
    setQuery('');
    onSelectCountry(country);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={[styles.backdrop, RTL_CONTAINER_STYLE]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.dismissArea} onPress={handleClose} />

        <View
          style={[
            styles.sheet,
            RTL_CONTAINER_STYLE,
            {
              backgroundColor: palette.background,
              paddingBottom: Math.max(insets.bottom + 14, 22),
            },
          ]}
        >
          <View style={styles.dragHandle} />

          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <Ionicons name="earth" size={18} color={COLORS.neonBlue} />
              <Text style={[styles.title, rtlTextStyle()]}>
                {FA.country.selectCountryTitle}
              </Text>
            </View>
            <Pressable
              onPress={handleClose}
              hitSlop={10}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              accessibilityLabel={FA.common.close}
            >
              <Ionicons name="close" size={20} color={COLORS.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.searchWrap}>
            <CountrySearchBar
              value={query}
              onChangeText={setQuery}
              onClear={() => setQuery('')}
              placeholder={FA.country.searchCountryPlaceholder}
            />
          </View>

          {query.trim().length === 0 && recentCountries.length > 0 ? (
            <View style={styles.recentWrap}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={RTL_CONTAINER_STYLE}
                contentContainerStyle={styles.recentList}
                keyboardShouldPersistTaps="handled"
              >
                {recentCountries.map((item) => {
                  const isCurrent = item.code === normalizedSelected;
                  return (
                    <Pressable
                      key={item.code}
                      onPress={() => handleChoose(item)}
                      style={({ pressed }) => [
                        styles.recentChip,
                        isCurrent && styles.recentChipActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.recentFlag}>{item.flag}</Text>
                      <Text style={[styles.recentName, isCurrent && styles.recentNameActive]}>
                        {item.nameFa}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          <FlatList
            data={countries}
            keyExtractor={(item) => item.code}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isCurrent = item.code === normalizedSelected;
              const count = countsMap?.[item.code];
              return (
                <Pressable
                  onPress={() => handleChoose(item)}
                  style={({ pressed }) => [
                    styles.countryRow,
                    isCurrent && styles.countryRowActive,
                    pressed && styles.rowPressed,
                  ]}
                >
                  <CountryFlag code={item.code} size="md" />

                  <View style={styles.countryInfo}>
                    <Text
                      style={[
                        styles.countryName,
                        isCurrent && styles.countryNameActive,
                        rtlTextStyle(),
                      ]}
                      numberOfLines={1}
                    >
                      {item.nameFa}
                    </Text>
                    <Text style={[styles.countrySub, rtlTextStyle()]} numberOfLines={1}>
                      {item.regionFa}
                      {typeof count === 'number'
                        ? ` • ${formatPersianNumber(count)} ${FA.common.stationsUnit}`
                        : ` • ${item.nameEn}`}
                    </Text>
                  </View>

                  {isCurrent ? (
                    <View style={styles.checkBadge}>
                      <Ionicons name="checkmark" size={16} color={COLORS.neonBlue} />
                    </View>
                  ) : (
                    <Ionicons name={rtlForwardIcon()} size={17} color={COLORS.textMuted} />
                  )}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <EmptyState
                icon="search-outline"
                title={FA.search.emptyTitle}
                subtitle={FA.search.emptySubtitle}
              />
            }
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    height: '78%',
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingTop: SPACING.xs,
  },
  dragHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(148, 163, 184, 0.35)',
    marginBottom: SPACING.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 16.5,
    color: COLORS.textPrimary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(13, 23, 41, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  recentWrap: {
    marginBottom: SPACING.xs,
  },
  recentList: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.xs,
    paddingBottom: 4,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  recentChipActive: {
    borderColor: COLORS.borderActive,
    backgroundColor: 'rgba(22, 139, 255, 0.16)',
  },
  recentFlag: {
    fontSize: 14,
  },
  recentName: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  recentNameActive: {
    fontFamily: FONTS.bold,
    color: COLORS.neonBlue,
  },
  listContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: 2,
    flexGrow: 1,
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 11,
    marginBottom: 8,
  },
  countryRowActive: {
    borderColor: COLORS.borderActive,
    backgroundColor: 'rgba(22, 139, 255, 0.14)',
  },
  countryInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  countryName: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  countryNameActive: {
    color: COLORS.neonBlue,
  },
  countrySub: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  checkBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(22, 139, 255, 0.18)',
    borderWidth: 1,
    borderColor: COLORS.borderActive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
  rowPressed: {
    backgroundColor: 'rgba(22, 139, 255, 0.12)',
  },
});
