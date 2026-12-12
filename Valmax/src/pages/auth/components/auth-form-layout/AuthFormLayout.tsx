import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export interface AuthFormLayoutProps {
  title: string;
  subtitle: string;
  /** Request-level error (wrong password, offline, ...), shown above the footer. */
  formError?: string | null;
  /** Fields and the submit button. */
  children: ReactNode;
  /** Under the form, e.g. the link to the other auth screen. */
  footer?: ReactNode;
}

/**
 * Shared frame of the signed-out screens: centered, keyboard-aware, scrollable column
 * with a heading, the form and an optional footer.
 */
export function AuthFormLayout({ title, subtitle, formError, children, footer }: AuthFormLayoutProps) {
  const colors = useColors();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.form}>
              <View style={styles.heading}>
                <ThemedText type="subtitle">{title}</ThemedText>
                <ThemedText themeColor="secondary">{subtitle}</ThemedText>
              </View>
              {children}
              {formError ? (
                <ThemedText style={[styles.formError, { color: colors.negative.solid }]}>{formError}</ThemedText>
              ) : null}
              {footer}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.four,
  },
  form: {
    width: '100%',
    maxWidth: MaxContentWidth / 2,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  heading: {
    gap: Spacing.one,
    marginBottom: Spacing.two,
  },
  formError: {
    textAlign: 'center',
  },
});
