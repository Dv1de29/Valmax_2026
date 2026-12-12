import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

import { SETTING_ROW_PADDING } from '../setting-row';

export interface SettingsSectionProps {
  title: string;
  /** Usually `SettingRow`s. A divider is drawn between consecutive children. */
  children: ReactNode;
}

/** A titled group of settings: bold heading above a rounded card of rows. */
export function SettingsSection({ title, children }: SettingsSectionProps) {
  const colors = useColors();
  // `false`/`null` children (e.g. `{isDev && <SettingRow ... />}`) don't get dividers.
  const rows = Children.toArray(children).filter(isValidElement);

  return (
    <View style={styles.section}>
      <ThemedText style={styles.title}>{title}</ThemedText>
      <View style={[styles.card, { backgroundColor: colors.surface.selected }]}>
        {rows.map((row, index) => (
          <Fragment key={row.key ?? index}>
            {index > 0 && (
              // The page background shows through as a thin line between rows.
              <View style={[styles.divider, { backgroundColor: colors.surface.background }]} />
            )}
            {row}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.three,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: 700,
  },
  card: {
    borderRadius: 28,
    overflow: 'hidden',
  },
  divider: {
    height: StyleSheet.hairlineWidth * 2,
    marginHorizontal: SETTING_ROW_PADDING,
  },
});
