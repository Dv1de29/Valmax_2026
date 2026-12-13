import { useRouter } from 'expo-router';
import { ChevronRight, Disc3, Swords } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useCountdown } from '@/hooks/use-countdown';
import { ROUTES } from '@/navigation/routes';
import type { PopBattleAllowanceApiResponse, WheelApiResponse } from '@/services/api/api.types';

import { formatDuration } from '../quest-meta';

interface DailyStripProps {
  wheel: WheelApiResponse | null;
  battles: PopBattleAllowanceApiResponse;
}

/** What resets every day, as two compact rows: the daily spin, and today's battle charges. */
export function DailyStrip({ wheel, battles }: DailyStripProps) {
  const router = useRouter();
  const colors = useColors();
  const q = colors.quest;
  const nextSpin = useCountdown(wheel?.canSpin ? null : wheel?.nextSpinAt);

  return (
    <View style={[styles.panel, { backgroundColor: q.panel, borderColor: q.line }]}>
      {wheel ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(ROUTES.spinWheel)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          <View style={[styles.icon, { backgroundColor: q.skySoft }]}>
            <Disc3 color={q.sky} size={20} />
          </View>
          <View style={styles.text}>
            <Text style={[styles.title, { color: q.text }]}>Daily spin</Text>
            <Text style={[styles.sub, { color: wheel.canSpin ? q.pink : q.textMuted }]}>
              {wheel.canSpin ? 'Ready to spin' : nextSpin !== null ? `Next in ${formatDuration(nextSpin)}` : 'Spun today'}
            </Text>
          </View>
          <ChevronRight color={q.textFaint} size={20} />
        </Pressable>
      ) : null}

      {wheel ? <View style={[styles.divider, { backgroundColor: q.line }]} /> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${battles.remaining} of ${battles.max} battles left today. Join a battle`}
        onPress={() => router.push(ROUTES.taskScan)}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <View style={[styles.icon, { backgroundColor: q.pinkSoft }]}>
          <Swords color={q.pink} size={20} />
        </View>
        <View style={styles.text}>
          <Text style={[styles.title, { color: q.text }]}>Pop battles</Text>
          <View style={styles.meter}>
            {Array.from({ length: battles.max }, (_, i) => (
              <Charge key={i} index={i} isFull={i < battles.remaining} />
            ))}
            <Text style={[styles.sub, { color: q.textMuted }]}>
              {battles.remaining} of {battles.max} left
            </Text>
          </View>
        </View>
        <Text style={[styles.cta, { color: q.sky }]}>Join</Text>
      </Pressable>
    </View>
  );
}

/** One battle charge; full ones fill in one after another when the board loads. */
function Charge({ index, isFull }: { index: number; isFull: boolean }) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const fill = useSharedValue(reduceMotion && isFull ? 1 : 0);
  useEffect(() => {
    const to = isFull ? 1 : 0;
    fill.set(reduceMotion ? to : withDelay(120 * index, withTiming(to, { duration: 380 })));
  }, [fill, index, isFull, reduceMotion]);
  const style = useAnimatedStyle(() => ({ width: `${fill.get() * 100}%` }));
  return (
    <View style={[styles.charge, { backgroundColor: colors.quest.lineStrong }]}>
      <Animated.View style={[styles.chargeFill, { backgroundColor: colors.quest.pink }, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three - 2,
  },
  pressed: {
    opacity: 0.7,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  sub: {
    fontSize: 12,
    fontWeight: '700',
  },
  meter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  charge: {
    width: 26,
    height: 7,
    borderRadius: 2,
    overflow: 'hidden',
  },
  chargeFill: {
    height: '100%',
  },
  cta: {
    fontSize: 14,
    fontWeight: '800',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.three + 40 + Spacing.three,
  },
});
