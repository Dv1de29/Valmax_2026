import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { HearingResultApiResponse } from '@/services/api/api.types';
import { Card } from '@/ui-components';
import { compareScores, formatDb } from '@/utils/digits-in-noise';

import { HEARING } from '../hearing-strings';

type HearingComparisonProps = {
  before: HearingResultApiResponse;
  after: HearingResultApiResponse;
};

/** Before vs. after: both scores, the change, and what it means in plain words. */
export function HearingComparison({ before, after }: HearingComparisonProps) {
  const colors = useColors();
  const { shift, verdict } = compareScores(before.score, after.score);
  const changeColor = verdict === 'clearly-worse' ? colors.negative.text : verdict === 'slightly-worse' ? colors.caution.text : colors.positive.text;
  const cells = [
    { label: HEARING.resultBefore, value: formatDb(before.score), color: colors.text.primary },
    { label: HEARING.resultAfter, value: formatDb(after.score), color: colors.text.primary },
    { label: HEARING.resultChange, value: formatDb(shift, { signed: true }), color: changeColor },
  ];

  return (
    <Card>
      <View style={styles.column}>
        <ThemedText themeColor="secondary" style={Type.label}>
          {HEARING.resultTitle}
        </ThemedText>
        <View style={styles.cells}>
          {cells.map((cell) => (
            <View key={cell.label} style={styles.cell}>
              <ThemedText type="small" themeColor="secondary">
                {cell.label}
              </ThemedText>
              <ThemedText style={[Type.heading, { color: cell.color }]}>{cell.value}</ThemedText>
            </View>
          ))}
        </View>
        <ThemedText>{HEARING.verdict(verdict, shift)}</ThemedText>
        {before.headphones !== after.headphones && (
          <ThemedText type="small" style={{ color: colors.caution.text }}>
            {HEARING.mixedSetup}
          </ThemedText>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  column: {
    gap: Spacing.three,
  },
  cells: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  cell: {
    flex: 1,
    gap: 2,
  },
});
