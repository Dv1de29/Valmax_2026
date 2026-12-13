import { RotateCcw } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ScreenPadding, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { HearingCheckApiResponse } from '@/services/api/api.types';
import { Card, ElevatedButton } from '@/ui-components';

import { formatWhen, HEARING } from '../hearing-strings';
import { HearingComparison } from './HearingComparison';
import { HearingSchedule } from './HearingSchedule';

type HearingOverviewProps = {
  check: HearingCheckApiResponse;
  onStart: () => void;
  /** Dev only (no time limits): forget today's tests. */
  onReset?: () => void;
};

/** What the check is, how the game works, today's two tests, and the next thing to do (or when to come back). */
export function HearingOverview({ check, onStart, onReset }: HearingOverviewProps) {
  const colors = useColors();
  const when = check.nextOpensAt ? formatWhen(check.nextOpensAt) : null;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {!check.timeLimits && (
        <ThemedText type="smallBold" style={{ color: colors.caution.text }}>
          {HEARING.devBadge}
        </ThemedText>
      )}

      {check.before && check.after && <HearingComparison before={check.before} after={check.after} />}

      <HearingSchedule check={check} />

      {check.available ? (
        <ElevatedButton isFullWidth onPress={onStart}>
          {check.available === 'BEFORE' ? HEARING.startBefore : HEARING.startAfter}
        </ElevatedButton>
      ) : check.waitReason ? (
        <Card variant="sunken">
          <ThemedText>{HEARING.wait(check.waitReason, when)}</ThemedText>
        </Card>
      ) : null}

      <View style={styles.section}>
        <ThemedText themeColor="secondary" style={Type.label}>
          {HEARING.whatTitle}
        </ThemedText>
        <ThemedText>{HEARING.what}</ThemedText>
      </View>

      <View style={styles.section}>
        <ThemedText themeColor="secondary" style={Type.label}>
          {HEARING.howTitle}
        </ThemedText>
        {HEARING.how.map((line, index) => (
          <View key={line} style={styles.bullet}>
            <ThemedText type="smallBold" style={styles.number}>
              {index + 1}
            </ThemedText>
            <ThemedText style={styles.flex}>{line}</ThemedText>
          </View>
        ))}
      </View>

      <ThemedText type="small" themeColor="tertiary">
        {HEARING.privacy}
      </ThemedText>

      {onReset && (
        <ElevatedButton variant="flat" isFullWidth icon={(color) => <RotateCcw color={color} size={18} />} onPress={onReset}>
          {HEARING.devReset}
        </ElevatedButton>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.four,
    paddingHorizontal: ScreenPadding,
    paddingBottom: Spacing.six,
  },
  section: {
    gap: Spacing.two,
  },
  bullet: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  number: {
    width: 20,
    textAlign: 'center',
  },
  flex: {
    flex: 1,
  },
});
