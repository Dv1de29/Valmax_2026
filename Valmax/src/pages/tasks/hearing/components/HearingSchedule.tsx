import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { HearingCheckApiResponse, HearingPhaseApi, HearingResultApiResponse } from '@/services/api/api.types';
import { Card } from '@/ui-components';

import { HEARING } from '../hearing-strings';

type Status = { label: string; tone: 'done' | 'open' | 'missed' | 'later' };

function statusOf(check: HearingCheckApiResponse, phase: HearingPhaseApi, result: HearingResultApiResponse | null): Status {
  if (result) return { label: HEARING.statusDone(result.score), tone: 'done' };
  if (check.available === phase) return { label: HEARING.statusOpen, tone: 'open' };
  if (check.waitReason === 'MISSED_BEFORE') return { label: HEARING.statusMissed, tone: 'missed' };
  return { label: HEARING.statusLater, tone: 'later' };
}

/** The cycle's two tests, when each is open and where I am in them, plus the once-a-day rule. */
export function HearingSchedule({ check }: { check: HearingCheckApiResponse }) {
  const colors = useColors();
  const toneColor = {
    done: colors.positive.text,
    open: colors.accent.solid,
    missed: colors.negative.text,
    later: colors.text.tertiary,
  };
  const rows = [
    { name: HEARING.beforeName, when: HEARING.beforeWhen, status: statusOf(check, 'BEFORE', check.before) },
    { name: HEARING.afterName, when: HEARING.afterWhen, status: statusOf(check, 'AFTER', check.after) },
  ];

  return (
    <Card>
      <View style={styles.column}>
        <ThemedText themeColor="secondary" style={Type.label}>
          {HEARING.scheduleTitle}
        </ThemedText>
        {rows.map((row, index) => (
          <View key={row.name} style={styles.row}>
            <ThemedText type="smallBold" style={styles.number}>
              {index + 1}
            </ThemedText>
            <View style={styles.text}>
              <ThemedText type="smallBold">{row.name}</ThemedText>
              <ThemedText type="small" themeColor="secondary">
                {row.when}
              </ThemedText>
            </View>
            <ThemedText type="smallBold" style={{ color: toneColor[row.status.tone] }}>
              {row.status.label}
            </ThemedText>
          </View>
        ))}
        <ThemedText type="small" themeColor="tertiary">
          {HEARING.rules}
        </ThemedText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  column: {
    gap: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  number: {
    width: 20,
    textAlign: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
