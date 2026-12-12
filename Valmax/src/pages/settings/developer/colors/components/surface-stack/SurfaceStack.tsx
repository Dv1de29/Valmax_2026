import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { SemanticColors } from '@/theme/colors';

type SurfaceName = keyof SemanticColors['surface'];

/** `background` is the outermost box; the rest nest inside it in the order they're declared. */
const OUTERMOST: SurfaceName = 'background';

export interface SurfaceStackProps {
  /** Path of the token being edited (`surface.top`), highlighted with an accent border. */
  selectedPath?: string | null;
  /** Called with `surface.<name>` when a box is tapped. */
  onSelect: (path: string) => void;
}

/**
 * Every `colors.surface` token as nested boxes, outermost first, each labelled
 * with its name and hex value: shows how the surfaces read when layered.
 */
export function SurfaceStack({ selectedPath, onSelect }: SurfaceStackProps) {
  const colors = useColors();
  const names = Object.keys(colors.surface) as SurfaceName[];
  const order = [OUTERMOST, ...names.filter((name) => name !== OUTERMOST)];

  return <SurfaceBox order={order} depth={0} selectedPath={selectedPath} onSelect={onSelect} />;
}

function SurfaceBox({
  order,
  depth,
  selectedPath,
  onSelect,
}: SurfaceStackProps & { order: SurfaceName[]; depth: number }) {
  const colors = useColors();
  const name = order[depth];
  if (!name) return null;

  const path = `surface.${name}`;
  const isSelected = path === selectedPath;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit ${path}`}
      // Taps on an inner box select that box, not its parents.
      onPress={() => onSelect(path)}
      style={[
        styles.box,
        {
          backgroundColor: colors.surface[name],
          borderColor: isSelected ? colors.accent.solid : colors.border.default,
          borderWidth: isSelected ? 2 : StyleSheet.hairlineWidth,
        },
      ]}>
      <ThemedText type="smallBold">{path}</ThemedText>
      <ThemedText type="code" themeColor="secondary">
        {colors.surface[name]}
      </ThemedText>
      <SurfaceBox order={order} depth={depth + 1} selectedPath={selectedPath} onSelect={onSelect} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: 20,
  },
});
