import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Type } from '@/constants/theme';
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
      <Text style={[Type.label, styles.title, { color: colors.text.tertiary }]} accessibilityRole="header">
        {title}
      </Text>
      <View style={[styles.card, { backgroundColor: colors.surface.top, borderColor: colors.border.default }]}>
        {rows.map((row, index) => (
          <Fragment key={row.key ?? index}>
            {index > 0 && (
              <View style={[styles.divider, { backgroundColor: colors.border.default }]} />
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
    gap: Spacing.two,
  },
  title: {
    paddingHorizontal: Spacing.one,
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: SETTING_ROW_PADDING,
  },
});
