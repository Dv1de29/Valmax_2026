import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { Spacing } from '@/constants/theme';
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
                ? { backgroundColor: colors.accent.solid, borderColor: colors.accent.solid }
                : { backgroundColor: colors.surface.top, borderColor: colors.border.default },
            ]}>
            <Text
              style={[
                styles.label,
                { color: isSelected ? colors.accent.onSolid : colors.text.primary },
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
    marginHorizontal: -Spacing.three,
    flexGrow: 0,
  },
  row: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  chip: {
    height: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: 22,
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
