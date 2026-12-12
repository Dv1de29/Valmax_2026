import React, { useId, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { FONT, VX } from '../theme';

export type NeonButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';

export interface NeonButtonProps {
  label: string;
  onPress: () => void;
  variant?: NeonButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** GTA-style button: magenta→amber gradient for primary actions, neon outlines for the rest. */
export function NeonButton({ label, onPress, variant = 'primary', disabled, loading, compact, style }: NeonButtonProps) {
  const [w, setW] = useState(0);
  const gid = `vxBtn${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const outline = variant === 'secondary' ? VX.cyan : variant === 'danger' ? VX.danger : variant === 'success' ? VX.success : VX.lineStrong;
  const filled = variant === 'primary';
  const h = compact ? 36 : 48;
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      onLayout={onLayout}
      style={({ pressed }) => [
        styles.base,
        { height: h, borderColor: filled ? 'transparent' : outline, shadowColor: filled ? VX.magenta : outline },
        filled ? styles.filledShadow : null,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {filled && w > 0 ? (
        <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={VX.magenta} />
              <Stop offset="1" stopColor={VX.amber} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width={w} height={h} rx={10} fill={`url(#${gid})`} />
        </Svg>
      ) : null}
      <View style={styles.row}>
        {loading ? <ActivityIndicator size="small" color={filled ? VX.obsidian : outline} style={styles.spinner} /> : null}
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.label, compact && styles.labelCompact, { color: filled ? VX.obsidian : variant === 'ghost' ? VX.text : outline }]}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 10,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    overflow: 'hidden',
    shadowOpacity: 0.5,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  filledShadow: { shadowOpacity: 0.8, elevation: 6 },
  row: { flexDirection: 'row', alignItems: 'center' },
  spinner: { marginRight: 8 },
  label: { fontSize: 14, fontWeight: '900', letterSpacing: 1.2, fontStyle: 'italic', fontFamily: FONT.display },
  labelCompact: { fontSize: 12, letterSpacing: 0.8 },
  disabled: { opacity: 0.45 },
  pressed: { transform: [{ scale: 0.97 }] },
});
