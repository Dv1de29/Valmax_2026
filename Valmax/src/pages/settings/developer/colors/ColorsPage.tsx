import { type ReactNode, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppearancePicker } from '@/components/AppearancePicker';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useColors } from '@/hooks/use-colors';
import { type ColorMode, type SemanticColors, semanticColors } from '@/theme/colors';
import {
  applyColorOverrides,
  type ColorOverrides,
  ColorsOverrideProvider,
} from '@/theme/ColorsOverrideProvider';
import { ScreenHeader } from '@/ui-components';

import { ColorEditor } from './components/color-editor';
import { ColorGroup } from './components/color-group';
import { ColorPreview } from './components/color-preview';
import { SurfaceStack } from './components/surface-stack';

const NO_OVERRIDES: Record<ColorMode, ColorOverrides> = { light: {}, dark: {} };

/** Reads `group.token` from a palette. */
function readToken(palette: SemanticColors, path: string): string {
  const [group, token] = path.split('.');
  return (palette as unknown as Record<string, Record<string, string>>)[group]?.[token] ?? '';
}

/**
 * Dev-only playground for the semantic color tokens in `@/theme/colors`.
 * Tap any token to change it; the whole page re-renders with the test palette.
 * Overrides live only on this page (and only until you leave it); copy the
 * "Changes" list into `theme/colors.ts` to keep them.
 */
export function ColorsPage() {
  const mode = useColorScheme();
  const realColors = useColors(); // outside the provider: the app palette, for the editor chrome
  const insets = useSafeAreaInsets();
  const [overrides, setOverrides] = useState(NO_OVERRIDES);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);

  const base = semanticColors[mode];
  const modeOverrides = overrides[mode];
  const testColors = useMemo(() => applyColorOverrides(base, modeOverrides), [base, modeOverrides]);

  const setToken = (path: string, value: string | null) =>
    setOverrides((current) => {
      const next = { ...current[mode] };
      if (value === null || value === readToken(base, path)) delete next[path];
      else next[path] = value;
      return { ...current, [mode]: next };
    });

  return (
    <View style={styles.container}>
      <ColorsOverrideProvider colors={testColors}>
        <ColorsContent
          mode={mode}
          overrides={overrides}
          selectedPath={selectedPath}
          onSelect={setSelectedPath}
          onResetAll={() => setOverrides((current) => ({ ...current, [mode]: {} }))}
          bottomInset={selectedPath ? Spacing.three : insets.bottom + Spacing.five}
        />
      </ColorsOverrideProvider>

      {selectedPath && (
        <View style={{ backgroundColor: realColors.surface.selected, paddingBottom: insets.bottom }}>
          <ColorEditor
            key={`${mode}:${selectedPath}`}
            path={selectedPath}
            value={readToken(testColors, selectedPath)}
            original={readToken(base, selectedPath)}
            onChange={(value) => setToken(selectedPath, value)}
            onReset={() => setToken(selectedPath, null)}
            onClose={() => setSelectedPath(null)}
          />
        </View>
      )}
    </View>
  );
}

interface ColorsContentProps {
  mode: ColorMode;
  overrides: Record<ColorMode, ColorOverrides>;
  selectedPath: string | null;
  onSelect: (path: string) => void;
  onResetAll: () => void;
  bottomInset: number;
}

/** Everything drawn with the test palette (rendered inside `ColorsOverrideProvider`). */
function ColorsContent({ mode, overrides, selectedPath, onSelect, onResetAll, bottomInset }: ColorsContentProps) {
  const colors = useColors();
  const changes = Object.entries(overrides[mode]);
  const otherMode: ColorMode = mode === 'dark' ? 'light' : 'dark';
  const otherCount = Object.keys(overrides[otherMode]).length;
  const changedPaths = useMemo(() => new Set(Object.keys(overrides[mode])), [overrides, mode]);
  // `surface` is shown as the nested stack; every other group as swatches.
  const groups = Object.entries(colors).filter(([name]) => name !== 'surface');

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Colors" showBack />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottomInset }]}>
        {/* Flip modes to compare; each mode keeps its own test colors. */}
        <AppearancePicker />
        <ThemedText type="small" themeColor="secondary">
          Tap a surface or token to change it. Changes only affect this page.
        </ThemedText>

        <Section title={`Changes (${mode})`}>
          {changes.length === 0 ? (
            <ThemedText type="small" themeColor="tertiary">
              None yet{otherCount ? ` · ${otherCount} in ${otherMode} mode` : ''}
            </ThemedText>
          ) : (
            <View style={[styles.changes, { backgroundColor: colors.surface.selected }]}>
              <ThemedText type="code" selectable>
                {changes.map(([path, value]) => `${path}: '${value}'`).join('\n')}
              </ThemedText>
              <Pressable accessibilityRole="button" onPress={onResetAll} style={styles.resetAll}>
                <ThemedText type="smallBold" themeColor="interactive">
                  Reset all ({mode})
                </ThemedText>
              </Pressable>
            </View>
          )}
        </Section>

        <Section title="Preview">
          <ColorPreview />
        </Section>

        <Section title="Surfaces">
          <SurfaceStack selectedPath={selectedPath} onSelect={onSelect} />
        </Section>

        <Section title="Tokens">
          {groups.map(([name, tokens]) => (
            <ColorGroup
              key={name}
              name={name}
              tokens={tokens}
              selectedPath={selectedPath}
              changedPaths={changedPaths}
              onSelect={onSelect}
            />
          ))}
        </Section>
      </ScrollView>
    </ThemedView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" themeColor="secondary">
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    gap: Spacing.four,
  },
  section: {
    gap: Spacing.two,
  },
  changes: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: 20,
  },
  resetAll: {
    alignSelf: 'flex-start',
  },
});
