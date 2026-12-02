import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING } from '@/constants/theme';
import { FA } from '@/localization/fa';
import { rtlRowDirection, rtlTextAlign } from '@/utils/rtl';

interface CountrySearchBarProps {
  value?: string;
  onChangeText?: (text: string) => void;
  onClear?: () => void;
  onPress?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  editable?: boolean;
}

export const CountrySearchBar: React.FC<CountrySearchBarProps> = ({
  value = '',
  onChangeText,
  onClear,
  onPress,
  placeholder = FA.explore.searchPlaceholder,
  autoFocus = false,
  editable = true,
}) => {
  if (!editable && onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.container,
          { flexDirection: rtlRowDirection() },
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name="search" size={18} color={COLORS.textSecondary} />
        <Text style={[styles.placeholderText, { textAlign: rtlTextAlign() }]} numberOfLines={1}>
          {placeholder}
        </Text>
      </Pressable>
    );
  }

  return (
    <View style={[styles.container, { flexDirection: rtlRowDirection() }]}>
      <Ionicons name="search" size={18} color={COLORS.textSecondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textMuted}
        autoFocus={autoFocus}
        returnKeyType="search"
        autoCorrect={false}
        style={[styles.input, { textAlign: rtlTextAlign() }]}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={onClear ?? (() => onChangeText?.(''))}
          hitSlop={8}
          style={styles.clearBtn}
        >
          <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 44,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(13, 23, 41, 0.88)',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
    gap: SPACING.xs,
  },
  input: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  placeholderText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    color: COLORS.textMuted,
  },
  clearBtn: {
    padding: 2,
  },
  pressed: {
    opacity: 0.85,
  },
});
