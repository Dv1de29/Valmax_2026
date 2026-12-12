import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export interface ColorGroupProps {
  /** Token group name, e.g. `accent`. */
  name: string;
  /** The group's tokens, e.g. `colors.accent`. */
  tokens: Record<string, string>;
  /** Path of the token being edited (`accent.solid`), highlighted. */
  selectedPath?: string | null;
  /** Paths that differ from the app palette, marked as changed. */
  changedPaths: ReadonlySet<string>;
  /** Called with `<group>.<token>` when a row is tapped. */
  onSelect: (path: string) => void;
}

/** One token group as a list of swatches: color chip, `group.token`, hex value. Tap a row to edit it. */
export function ColorGroup({ name, tokens, selectedPath, changedPaths, onSelect }: ColorGroupProps) {
  const colors = useColors();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface.selected }]}>
      <ThemedText type="smallBold">{name}</ThemedText>
      {Object.entries(tokens).map(([token, value]) => {
        const path = `${name}.${token}`;
        const isSelected = path === selectedPath;
        return (
          <Pressable
            key={token}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${path}`}
            onPress={() => onSelect(path)}
            style={[styles.row, isSelected && { backgroundColor: colors.surface.top }]}>
            <View style={[styles.chip, { backgroundColor: value, borderColor: colors.border.strong }]} />
            <ThemedText type="small" style={styles.token}>
              {path}
              {changedPaths.has(path) ? ' •' : ''}
            </ThemedText>
            <ThemedText type="code" themeColor="secondary">
              {value}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const CHIP_SIZE = 28;

const styles = StyleSheet.create({
  card: {
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    marginHorizontal: -Spacing.two,
    borderRadius: 12,
  },
  chip: {
    width: CHIP_SIZE,
    height: CHIP_SIZE,
    borderRadius: CHIP_SIZE / 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  token: {
    flex: 1,
  },
});
