import { Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ElevatedButton } from '@/ui-components';

/** Real components and text drawn with the current (possibly overridden) palette. */
export function ColorPreview() {
  const colors = useColors();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface.selected }]}>
      <ThemedText type="subtitle">Heading</ThemedText>
      <ThemedText>Primary text on a card.</ThemedText>
      <ThemedText themeColor="secondary">Secondary text for captions.</ThemedText>
      <ThemedText themeColor="interactive">Interactive link text</ThemedText>

      <View style={styles.buttons}>
        <ElevatedButton>Primary</ElevatedButton>
        <ElevatedButton variant="secondary">Secondary</ElevatedButton>
        <ElevatedButton variant="accent">Accent</ElevatedButton>
        <ElevatedButton variant="positive">Positive</ElevatedButton>
        <ElevatedButton variant="destructive">Delete</ElevatedButton>
        <ElevatedButton variant="flat">Flat</ElevatedButton>
        <ElevatedButton icon={(color) => <Plus color={color} />} accessibilityLabel="Add" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: 20,
  },
  buttons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
});
