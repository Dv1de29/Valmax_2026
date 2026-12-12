import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { Radius, ScreenPadding, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { ShopCategoryApi } from '@/services/api/api.types';

/** `null` is "All". */
export type ShopFilter = ShopCategoryApi | null;

const CHIPS: { label: string; value: ShopFilter }[] = [
  { label: 'All', value: null },
  { label: 'Food', value: 'FOOD' },
  { label: 'Drinks', value: 'DRINKS' },
  { label: 'Merch', value: 'MERCH' },
  { label: 'Perks', value: 'PERKS' },
];

interface CategoryChipsProps {
  value: ShopFilter;
  onChange: (value: ShopFilter) => void;
}

/** Category filter as a row of pills that scrolls sideways. */
export function CategoryChips({ value, onChange }: CategoryChipsProps) {
  const colors = useColors();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.scroller}
      accessibilityRole="tablist">
      {CHIPS.map((chip) => {
        const isSelected = chip.value === value;
        return (
          <Pressable
            key={chip.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onChange(chip.value)}
            style={[
              styles.chip,
              isSelected
                ? { backgroundColor: colors.text.primary, borderColor: colors.text.primary }
                : { backgroundColor: colors.surface.top, borderColor: colors.border.default },
            ]}>
            <Text
              style={[
                styles.label,
                { color: isSelected ? colors.text.inverted : colors.text.secondary },
                isSelected && styles.labelSelected,
              ]}>
              {chip.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroller: {
    marginHorizontal: -ScreenPadding,
    flexGrow: 0,
  },
  row: {
    gap: Spacing.two,
    paddingHorizontal: ScreenPadding,
  },
  chip: {
    height: 42,
    paddingHorizontal: Spacing.three + 2,
    borderRadius: Radius.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  labelSelected: {
    fontWeight: '800',
  },
});
