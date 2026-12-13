import { type LucideIcon, Shirt, Sparkles, UtensilsCrossed } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { Radius, ScreenPadding, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { ShopCategoryApi } from '@/services/api/api.types';

/** A filter chip: the backend categories it shows; `null` is "All". */
export type ShopFilter = readonly ShopCategoryApi[] | null;

const CHIPS: { label: string; icon?: LucideIcon; value: ShopFilter }[] = [
  { label: 'All', value: null },
  { label: 'Food & Drinks', icon: UtensilsCrossed, value: ['FOOD', 'DRINKS'] },
  { label: 'Merch', icon: Shirt, value: ['MERCH'] },
  { label: 'Experiences', icon: Sparkles, value: ['PERKS'] },
];

/** Whether an item of `category` passes `filter`. */
export function matchesFilter(filter: ShopFilter, category: ShopCategoryApi): boolean {
  return filter === null || filter.includes(category);
}

interface CategoryChipsProps {
  value: ShopFilter;
  onChange: (value: ShopFilter) => void;
}

/** Category filter as a row of pills (icon + label) that scrolls sideways; the selected one is pink. */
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
        const foreground = isSelected ? colors.streak.onSolid : colors.text.primary;
        const Icon = chip.icon;
        return (
          <Pressable
            key={chip.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onChange(chip.value)}
            hitSlop={CHIP_HIT_SLOP}
            style={[
              styles.chip,
              isSelected
                ? { backgroundColor: colors.streak.solid, borderColor: colors.streak.solid }
                : { backgroundColor: colors.surface.top, borderColor: colors.border.default },
            ]}>
            {Icon ? <Icon color={foreground} size={14} strokeWidth={2} /> : null}
            <Text style={[styles.label, { color: foreground }, isSelected && styles.labelSelected]}>{chip.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const CHIP_HIT_SLOP = { top: 5, bottom: 5 };

const styles = StyleSheet.create({
  scroller: {
    marginHorizontal: -ScreenPadding,
    marginVertical: -5,
    flexGrow: 0,
  },
  row: {
    gap: 6,
    paddingHorizontal: ScreenPadding,
    paddingVertical: 5,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: Spacing.two + 4,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  labelSelected: {
    fontWeight: '700',
  },
});
