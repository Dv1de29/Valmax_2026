import { useRouter } from 'expo-router';
import { ScanLine } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, ScreenPadding, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import type { QuestBoardApiResponse } from '@/services/api/api.types';

import { ProgressRing } from './ProgressRing';
import { Starfield } from './Starfield';

interface QuestHudProps {
  board: QuestBoardApiResponse;
  topInset: number;
}

/**
 * The top of the quest log: title (over a starfield in dark mode), a scan shortcut, and my standing as a game HUD —
 * quests done (ring), XP earned from quests, and today's battle charges.
 */
export function QuestHud({ board, topInset }: QuestHudProps) {
  const router = useRouter();
  const colors = useColors();
  const q = colors.quest;
  // The starfield is a night sky: only in dark mode.
  const isDark = useColorScheme() === 'dark';

  return (
    <View style={[styles.container, { paddingTop: topInset + Spacing.three }]}>
      {isDark ? <Starfield /> : null}
      <View style={styles.titleRow}>
        <View style={styles.titles}>
          <Text style={[styles.eyebrow, { color: q.sky }]}>Nibiru quest log</Text>
          <Text style={[styles.title, { color: q.text }]} accessibilityRole="header">
            Quests
          </Text>
          <Text style={[styles.subtitle, { color: q.textMuted }]}>Complete quests, earn XP, level up your festival.</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Scan a quest code"
          onPress={() => router.push(ROUTES.taskScan)}
          style={({ pressed }) => [styles.scan, { borderColor: q.lineStrong, backgroundColor: q.panel }, pressed && styles.pressed]}>
          <ScanLine color={q.text} size={20} />
        </Pressable>
      </View>

      <View style={[styles.hud, { backgroundColor: q.panel, borderColor: q.line }]}>
        <ProgressRing done={board.completed} total={board.total} />
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={[styles.statLabel, { color: q.textFaint }]}>XP from quests</Text>
            <Text style={[styles.statValue, { color: q.sky }]}>{board.xpEarned.toLocaleString()}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: q.line }]} />
          <View style={styles.stat}>
            <Text style={[styles.statLabel, { color: q.textFaint }]}>Battles today</Text>
            <View style={styles.charges} accessibilityLabel={`${board.battles.remaining} of ${board.battles.max} battles left today`}>
              {Array.from({ length: board.battles.max }, (_, i) => (
                <View
                  key={i}
                  style={[styles.charge, { backgroundColor: i < board.battles.remaining ? q.pink : q.lineStrong }]}
                />
              ))}
              <Text style={[styles.chargeText, { color: q.textMuted }]}>{board.battles.remaining} left</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: ScreenPadding,
    paddingBottom: Spacing.two,
    gap: Spacing.four - 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  titles: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 38,
    lineHeight: 42,
    fontWeight: '900',
    letterSpacing: -1.2,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  scan: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.two,
  },
  pressed: {
    opacity: 0.7,
  },
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three + 4,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stats: {
    flex: 1,
    gap: Spacing.two + 2,
  },
  stat: {
    gap: 4,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  charges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  charge: {
    width: 22,
    height: 8,
    borderRadius: 2,
  },
  chargeText: {
    marginLeft: 4,
    fontSize: 12,
    fontWeight: '700',
  },
});
