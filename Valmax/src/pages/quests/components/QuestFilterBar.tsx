import { ArrowUpDown } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { ScreenPadding } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

import { FILTERS, type QuestFilter, type QuestSort, SORTS } from '../quest-meta';

interface QuestFilterBarProps {
  filter: QuestFilter;
  onFilter: (filter: QuestFilter) => void;
  sort: QuestSort;
  onSort: (sort: QuestSort) => void;
}

/** Category chips (pink when selected) and a sort pill that cycles Recommended → Most XP → Quickest. */
export function QuestFilterBar({ filter, onFilter, sort, onSort }: QuestFilterBarProps) {
  const colors = useColors();
  const q = colors.quest;
  const sortIndex = SORTS.findIndex((option) => option.value === sort);
  const nextSort = SORTS[(sortIndex + 1) % SORTS.length].value;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroller} contentContainerStyle={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sorted by ${SORTS[sortIndex].label}. Change sort`}
        onPress={() => onSort(nextSort)}
        hitSlop={CHIP_HIT_SLOP}
        style={({ pressed }) => [styles.chip, styles.sort, { borderColor: q.sky }, pressed && styles.pressed]}>
        <ArrowUpDown color={q.sky} size={13} strokeWidth={2.4} />
        <Text style={[styles.label, { color: q.sky }]}>{SORTS[sortIndex].label}</Text>
      </Pressable>
      {FILTERS.map((option) => {
        const isSelected = option.value === filter;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onFilter(option.value)}
            hitSlop={CHIP_HIT_SLOP}
            style={({ pressed }) => [
              styles.chip,
              isSelected ? { backgroundColor: q.pink, borderColor: q.pink } : { backgroundColor: q.panel, borderColor: q.line },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.label, { color: isSelected ? q.onPink : q.textMuted }]}>{option.label}</Text>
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
    gap: 8,
    paddingHorizontal: ScreenPadding,
    paddingVertical: 5,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    borderWidth: 1,
  },
  sort: {
    borderStyle: 'solid',
  },
  pressed: {
    opacity: 0.75,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
  },
});
