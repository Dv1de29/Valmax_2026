import { Search, X } from 'lucide-react-native';
import { type ComponentRef, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export interface SearchBarProps extends Omit<TextInputProps, 'style' | 'ref'> {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  /**
   * Makes the bar a button that looks like a search field (e.g. to open a search screen).
   * Typing is disabled while it's set.
   */
  onPressBar?: () => void;
  /** Shows a ✕ inside the field while there's text. */
  onClear?: () => void;
}

/**
 * Rounded search field with a magnifier icon. Either a real input, or (with `onPressBar`)
 * a tappable placeholder that opens a search screen.
 *
 * @example
 * <SearchBar placeholder="Search friends" onPressBar={() => router.push(ROUTES.friendSearch)} />
 * <SearchBar value={query} onChangeText={setQuery} onClear={() => setQuery('')} autoFocus />
 */
export function SearchBar({ ref, onPressBar, onClear, placeholder, value, ...inputProps }: SearchBarProps) {
  const colors = useColors();
  const barStyle = [styles.bar, { backgroundColor: colors.surface.top, borderColor: colors.border.default }];

  if (onPressBar) {
    return (
      <Pressable
        accessibilityRole="search"
        accessibilityLabel={placeholder}
        onPress={onPressBar}
        style={({ pressed }) => [...barStyle, pressed && styles.pressed]}>
        <Search color={colors.text.secondary} size={20} />
        <ThemedText themeColor="tertiary" style={styles.placeholder} numberOfLines={1}>
          {placeholder}
        </ThemedText>
      </Pressable>
    );
  }

  return (
    <View style={barStyle}>
      <Search color={colors.text.secondary} size={20} />
      <TextInput
        ref={ref}
        value={value}
        placeholder={placeholder}
        placeholderTextColor={colors.text.tertiary}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        {...inputProps}
        style={[styles.input, { color: colors.text.primary }]}
      />
      {onClear && value ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={Spacing.two} onPress={onClear}>
          <X color={colors.text.secondary} size={18} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: 52,
    paddingHorizontal: Spacing.three + 2,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    fontWeight: '500',
  },
  placeholder: {
    flex: 1,
    fontSize: 16,
  },
  pressed: {
    opacity: 0.7,
  },
});
