import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/ThemedView';
import { MaxContentWidth, Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { GradientFill } from '@/ui-components';

const MARK_SIZE = 64;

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
 * Shared frame of the signed-out screens: the Valmax mark, then a
 * centered, keyboard-aware column with the heading, the form and an optional footer.
 */
export function AuthFormLayout({ title, subtitle, formError, children, footer }: AuthFormLayoutProps) {
  const colors = useColors();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.form}>
              <View style={styles.brand}>
                <View style={styles.mark}>
                  <GradientFill from={colors.brand.gradientStart} to={colors.brand.gradientEnd} />
                  <Text style={[styles.markLetter, { color: colors.festival.onArt }]}>V</Text>
                </View>
                <View>
                  <Text style={[styles.wordmark, { color: colors.text.primary }]}>VALMAX</Text>
                  <Text style={[Type.label, { color: colors.accent.text }]}>Nibiru 2026 companion</Text>
                </View>
              </View>

              <View style={styles.heading}>
                <Text style={[Type.title, { color: colors.text.primary }]} accessibilityRole="header">
                  {title}
                </Text>
                <Text style={[Type.body, { color: colors.text.secondary }]}>{subtitle}</Text>
              </View>
              {children}
              {formError ? (
                <View style={[styles.formError, { backgroundColor: colors.negative.surface }]}>
                  <Text style={[Type.caption, styles.formErrorText, { color: colors.negative.text }]}>{formError}</Text>
                </View>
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
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    marginBottom: Spacing.four,
  },
  mark: {
    width: MARK_SIZE,
    height: MARK_SIZE,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  markLetter: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '900',
    letterSpacing: -1,
  },
  wordmark: {
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '900',
    letterSpacing: 3,
  },
  heading: {
    gap: Spacing.one,
    marginBottom: Spacing.two,
  },
  formError: {
    borderRadius: Radius.sm,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  formErrorText: {
    textAlign: 'center',
  },
});
