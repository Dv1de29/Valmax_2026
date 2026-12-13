import { Star } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { VX } from '../theme';

const STARS = [1, 2, 3, 4, 5];

export function StarRow({ value, size = 14, emptyColor }: { value: number; size?: number; emptyColor: string }) {
  const filled = Math.round(value);
  return (
    <View style={styles.row} accessibilityLabel={`${value.toFixed(1)} din 5 stele`}>
      {STARS.map((star) => (
        <Star key={star} size={size} color={star <= filled ? VX.star : emptyColor} fill={star <= filled ? VX.star : 'transparent'} strokeWidth={2} />
      ))}
    </View>
  );
}

export function StarPicker({ value, onChange, emptyColor }: { value: number; onChange: (stars: number) => void; emptyColor: string }) {
  return (
    <View style={styles.picker}>
      {STARS.map((star) => (
        <Pressable
          key={star}
          onPress={() => onChange(star)}
          hitSlop={6}
          style={styles.pick}
          accessibilityRole="button"
          accessibilityLabel={star === 1 ? '1 stea' : `${star} stele`}
          accessibilityState={{ selected: star === value }}>
          <Star size={30} color={star <= value ? VX.star : emptyColor} fill={star <= value ? VX.star : 'transparent'} strokeWidth={1.8} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2 },
  picker: { flexDirection: 'row', gap: 6 },
  pick: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});
