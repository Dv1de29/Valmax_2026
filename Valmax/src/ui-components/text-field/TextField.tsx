import { type ComponentRef, type Ref, useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export type TextFieldRef = ComponentRef<typeof TextInput>;

export interface TextFieldProps extends Omit<TextInputProps, 'style' | 'ref'> {
  ref?: Ref<TextFieldRef>;
  label: string;
  /** Shown under the field in red; also outlines the field. */
  error?: string | null;
}

/**
 * Labelled text input in the app's style, with focus and error states.
 * Pass `ref` to reach the inner `TextInput` (e.g. to focus the next field on submit).
 *
 * @example
 * <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" error={errors.email} />
 */
export function TextField({ ref, label, error, onFocus, onBlur, ...inputProps }: TextFieldProps) {
  const colors = useColors();
  const [isFocused, setIsFocused] = useState(false);

  const borderColor = error ? colors.negative.solid : isFocused ? colors.accent.solid : colors.border.default;

  return (
    <View style={styles.container}>
      <ThemedText type="smallBold" themeColor="secondary">
        {label}
      </ThemedText>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        placeholderTextColor={colors.text.tertiary}
        {...inputProps}
        onFocus={(event) => {
          setIsFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setIsFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          { color: colors.text.primary, backgroundColor: colors.surface.selected, borderColor },
        ]}
      />
      {error ? (
        <ThemedText type="small" style={{ color: colors.negative.solid }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.one,
  },
  input: {
    height: 52,
    paddingHorizontal: Spacing.three,
    borderRadius: 16,
    borderWidth: 1.5,
    fontSize: 16,
  },
});
