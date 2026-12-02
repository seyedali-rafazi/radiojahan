import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '@/constants/theme';
import { getCountryByCode } from '@/features/countries/data/countries';

interface CountryFlagProps {
  code?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

export const CountryFlag: React.FC<CountryFlagProps> = ({ code, size = 'md' }) => {
  const country = getCountryByCode(code);
  const flag = country?.flag || '🌐';

  const dimensions =
    size === 'sm'
      ? { width: 28, height: 22, fontSize: 16 }
      : size === 'lg'
        ? { width: 46, height: 34, fontSize: 26 }
        : { width: 38, height: 28, fontSize: 21 };

  return (
    <View
      style={[
        styles.badge,
        {
          width: dimensions.width,
          height: dimensions.height,
        },
      ]}
    >
      <Text style={{ fontSize: dimensions.fontSize, lineHeight: dimensions.fontSize + 4 }}>
        {flag}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: RADIUS.xs,
    backgroundColor: 'rgba(19, 33, 58, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
