import { UtensilsCrossed } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FONT, VX } from '../theme';

type RestaurantModePillProps = {
  count: number;
  bottom: number;
  onPress: () => void;
};

export function RestaurantModePill({ count, bottom, onPress }: RestaurantModePillProps) {
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.pill, pressed && styles.pressed]} accessibilityRole="button">
        <UtensilsCrossed size={16} color={VX.obsidian} strokeWidth={2.5} />
        <Text style={styles.label}>Toate restaurantele ({count})</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    borderRadius: 22,
    backgroundColor: VX.coral,
    shadowColor: VX.coral,
    shadowOpacity: 0.6,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  label: { color: VX.obsidian, fontSize: 14, fontWeight: '900', letterSpacing: 0.3, fontFamily: FONT.body },
  pressed: { opacity: 0.85 },
});
