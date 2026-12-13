import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { SquadMultiplierTierApi } from '@/services/api/api.types';

import { formatMultiplier } from '@/utils/squad-multiplier';

export interface MultiplierTiersProps {
  /** From the backend, ascending. */
  tiers: SquadMultiplierTierApi[];
  /** The tier that applies to this squad (highlighted), or `null` below the first. */
  active: SquadMultiplierTierApi | null;
}

/** "The more of you, the higher the multiplier": one chip per tier, the current one highlighted. */
export function MultiplierTiers({ tiers, active }: MultiplierTiersProps) {
  const colors = useColors();

  return (
    <View style={styles.container}>
      <ThemedText type="small" themeColor="secondary">
        The more of you there are, the higher the multiplier:
      </ThemedText>
      <View style={styles.chips}>
        {tiers.map((tier, index) => {
          const isActive = tier.minMembers === active?.minMembers;
          const isLast = index === tiers.length - 1;
          const textColor = isActive ? colors.accent.onSolid : colors.text.primary;
          return (
            <View
              key={tier.minMembers}
              accessibilityLabel={`${formatMultiplier(tier.multiplier)} with ${tier.minMembers}${isLast ? ' or more' : ''} people${isActive ? ', current' : ''}`}
              style={[styles.chip, { backgroundColor: isActive ? colors.accent.solid : colors.surface.underground }]}>
              <ThemedText type="smallBold" style={[styles.multiplier, { color: textColor }]}>
                {formatMultiplier(tier.multiplier)}
              </ThemedText>
              <ThemedText
                type="small"
                style={[styles.people, { color: isActive ? colors.accent.onSolid : colors.text.secondary }]}>
                {tier.minMembers}
                {isLast ? '+' : ''} ppl
              </ThemedText>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  chips: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  chip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderRadius: 12,
  },
  multiplier: {
    fontSize: 16,
    lineHeight: 22,
  },
  people: {
    fontSize: 12,
    lineHeight: 16,
  },
});
