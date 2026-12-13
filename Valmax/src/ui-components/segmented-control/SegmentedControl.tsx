import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { useColors } from '@/hooks/use-colors';

export interface SegmentedControlOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Equal-width tabs in a sunken track; the selected one is raised. For switching between a few views or
 * values (Daily / Festival, System / Light / Dark).
 *
 * @example
 * <SegmentedControl options={[{ value: 'DAILY', label: 'Daily' }, …]} value={period} onChange={setPeriod} />
 */
export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  const colors = useColors();

  return (
    <View accessibilityRole="tablist" style={[styles.group, { backgroundColor: colors.surface.underground }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.option, selected && { backgroundColor: colors.surface.selected }]}>
            <ThemedText type="smallBold" style={{ color: selected ? colors.text.primary : colors.text.secondary }}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
});
