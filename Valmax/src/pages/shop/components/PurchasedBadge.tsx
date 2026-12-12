import { Check } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

/** Green "Purchased" pill shown in place of the price once an item is bought. */
export function PurchasedBadge() {
  const colors = useColors();
  return (
    <View style={[styles.badge, { backgroundColor: colors.positive.surface }]}>
      <Check color={colors.positive.text} size={14} strokeWidth={3} />
      <Text style={[styles.text, { color: colors.positive.text }]}>Purchased</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Spacing.three,
  },
  text: {
    fontSize: 13,
    fontWeight: '800',
  },
});
