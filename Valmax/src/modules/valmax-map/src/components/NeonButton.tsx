import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { FONT, VX } from '../theme';

const SHOP_PINK = '#F4579F';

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

/** GTA-style button: solid shop pink for primary actions, neon outlines for the rest. */
export function NeonButton({ label, onPress, variant = 'primary', disabled, loading, compact, style }: NeonButtonProps) {
  const outline = variant === 'secondary' ? VX.cyan : variant === 'danger' ? VX.danger : variant === 'success' ? VX.success : VX.lineStrong;
  const filled = variant === 'primary';
  const h = compact ? 36 : 48;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={({ pressed }) => [
        styles.base,
        {
          height: h,
          backgroundColor: filled ? SHOP_PINK : 'rgba(255, 255, 255, 0.04)',
          borderColor: filled ? 'transparent' : outline,
          shadowColor: filled ? SHOP_PINK : outline,
        },
        filled ? styles.filledShadow : null,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? <ActivityIndicator size="small" color={filled ? '#FFFFFF' : outline} style={styles.spinner} /> : null}
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.label, compact && styles.labelCompact, { color: filled ? '#FFFFFF' : variant === 'ghost' ? VX.text : outline }]}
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
