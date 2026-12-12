import { X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Fonts, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { IconButton } from '@/ui-components';

/** Quick picks; type any hex for anything else. */
const PRESETS = [
  '#000000', '#111111', '#2A2A2A', '#666666', '#AAAAAA', '#F2F2F2', '#FFFFFF',
  '#DC2626', '#F97316', '#F59E0B', '#FBBF24', '#84CC16', '#10B981', '#059669',
  '#14B8A6', '#06B6D4', '#0284C7', '#2563EB', '#4F46E5', '#7C3AED', '#C026D3', '#DB2777',
];

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export interface ColorEditorProps {
  /** Token being edited, e.g. `accent.solid`. */
  path: string;
  /** Current (possibly overridden) value. */
  value: string;
  /** Value in the app palette, restored by Reset. */
  original: string;
  onChange: (value: string) => void;
  onReset: () => void;
  onClose: () => void;
}

/**
 * Bottom panel to change one token: hex input (applied live while valid) and preset chips.
 * Give it `key={path}` so the input resets when another token is selected.
 */
export function ColorEditor({ path, value, original, onChange, onReset, onClose }: ColorEditorProps) {
  const colors = useColors();
  const [draft, setDraft] = useState(value);
  const isValid = HEX.test(draft);

  const apply = (next: string) => {
    setDraft(next);
    if (HEX.test(next)) onChange(next.toUpperCase());
  };

  return (
    <View style={[styles.panel, { backgroundColor: colors.surface.selected, borderColor: colors.border.default }]}>
      <View style={styles.header}>
        <ThemedText type="smallBold" style={styles.path}>
          {path}
        </ThemedText>
        <IconButton icon={(color) => <X color={color} size={20} />} accessibilityLabel="Close editor" onPress={onClose} />
      </View>

      <View style={styles.inputRow}>
        <View style={[styles.preview, { backgroundColor: isValid ? draft : value, borderColor: colors.border.strong }]} />
        <TextInput
          value={draft}
          onChangeText={(text) => apply(text.startsWith('#') ? text : `#${text}`)}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={9}
          placeholder="#RRGGBB"
          placeholderTextColor={colors.text.tertiary}
          style={[
            styles.input,
            {
              color: colors.text.primary,
              borderColor: isValid ? colors.border.default : colors.negative.solid,
              backgroundColor: colors.surface.background,
            },
          ]}
        />
        <Pressable
          accessibilityRole="button"
          disabled={value === original}
          onPress={() => {
            setDraft(original);
            onReset();
          }}
          style={({ pressed }) => [styles.reset, (pressed || value === original) && styles.dimmed]}>
          <ThemedText type="smallBold" themeColor="interactive">
            Reset
          </ThemedText>
        </Pressable>
      </View>
      <ThemedText type="small" themeColor="tertiary">
        Original {original}
      </ThemedText>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presets}>
        {PRESETS.map((preset) => (
          <Pressable
            key={preset}
            accessibilityRole="button"
            accessibilityLabel={`Use ${preset}`}
            onPress={() => apply(preset)}
            style={[
              styles.presetChip,
              {
                backgroundColor: preset,
                borderColor: preset === value ? colors.accent.solid : colors.border.strong,
                borderWidth: preset === value ? 3 : StyleSheet.hairlineWidth,
              },
            ]}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const CHIP = 32;

const styles = StyleSheet.create({
  panel: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  path: {
    flex: 1,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  preview: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    height: 40,
    paddingHorizontal: Spacing.two,
    borderRadius: 12,
    borderWidth: 1,
    fontFamily: Fonts?.mono,
    fontSize: 16,
  },
  reset: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
  },
  dimmed: {
    opacity: 0.4,
  },
  presets: {
    gap: Spacing.two,
    paddingVertical: Spacing.one,
  },
  presetChip: {
    width: CHIP,
    height: CHIP,
    borderRadius: CHIP / 2,
  },
});
