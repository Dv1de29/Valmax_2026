import { View, type ViewProps } from 'react-native';

import { useColors } from '@/hooks/use-colors';
import type { SemanticColors } from '@/theme/colors';

export type SurfaceColor = keyof SemanticColors['surface'];

export type ThemedViewProps = ViewProps & {
  /** Which surface token paints the background. Default `background`. */
  type?: SurfaceColor;
};

export function ThemedView({ style, type = 'background', ...otherProps }: ThemedViewProps) {
  const colors = useColors();

  return <View style={[{ backgroundColor: colors.surface[type] }, style]} {...otherProps} />;
}
