import { CalendarDays, Sparkles, Star, Users } from "lucide-react-native";
import { useEffect, useId } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";

import { Radius, Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import type {
  PlayerProgressApiResponse,
  WristbandApi,
} from "@/services/api/api.types";

import { useHomeShadow } from "./home-shadow";

const WRISTBANDS: Record<WristbandApi, string> = {
  ROOKIE: "Rookie",
  MAINSTAGE: "Mainstage",
  LEGEND: "Legend",
};

const RING = 96;
const STROKE = 8;
const RADIUS = (RING - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ProgressHeroProps {
  progress: PlayerProgressApiResponse;
  /** Squad XP multiplier, when in a squad (e.g. 1.5). */
  multiplier: number | null;
}

/**
 * The player's status on a calm solid card: a level ring (the brand gradient marks XP progress), total
 * XP and what's left to the next level beside it, then wristband, squad multiplier and hype as quiet chips.
 */
export function ProgressHero({ progress, multiplier }: ProgressHeroProps) {
  const colors = useColors();
  const shadow = useHomeShadow("card");
  const span = progress.nextLevelXp - progress.levelStartXp;
  const fraction =
    span > 0 ? Math.min(1, (progress.xp - progress.levelStartXp) / span) : 0;
  const toNext = Math.max(0, progress.nextLevelXp - progress.xp);

  return (
    <View style={[styles.card, shadow, { backgroundColor: colors.surface.top, borderColor: colors.border.strong }]}>
      <View style={styles.top}>
        <LevelRing level={progress.level} fraction={fraction} />
        <View style={styles.numbers}>
          <Text style={[Type.label, { color: colors.text.tertiary }]}>
            Total XP
          </Text>
          <Text
            style={[styles.xp, { color: colors.text.primary }]}
            accessibilityLabel={`${progress.xp} XP`}
          >
            {progress.xp.toLocaleString()}
          </Text>
          <Text style={[Type.caption, { color: colors.text.secondary }]}>
            {toNext.toLocaleString()} XP to level {progress.level + 1}
          </Text>
        </View>
      </View>

      <View style={styles.chips}>
        {progress.festivalDay ? (
          <Chip
            icon={CalendarDays}
            label={`Day ${progress.festivalDay} of ${progress.festivalDays}`}
          />
        ) : null}
        <Chip icon={Sparkles} label={WRISTBANDS[progress.wristband]} />
        {multiplier && multiplier > 1 ? (
          <Chip icon={Users} label={`x${multiplier} squad XP`} highlight />
        ) : null}
        <View
          style={[
            styles.chip,
            styles.hype,
            { backgroundColor: colors.surface.underground },
          ]}
          accessibilityLabel={`Hype ${progress.hypeLevel} of ${progress.maxHype}`}
        >
          {Array.from({ length: progress.maxHype }, (_, i) => {
            const on = i < progress.hypeLevel;
            return (
              <Star
                key={i}
                size={13}
                color={on ? colors.streak.solid : colors.text.disabled}
                fill={on ? colors.streak.solid : "transparent"}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

function LevelRing({ level, fraction }: { level: number; fraction: number }) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const id = `ring${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const shown = useSharedValue(reduceMotion ? fraction : 0);

  useEffect(() => {
    shown.set(
      reduceMotion
        ? fraction
        : withTiming(fraction, {
            duration: 1100,
            easing: Easing.out(Easing.cubic),
          }),
    );
  }, [fraction, reduceMotion, shown]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRCUMFERENCE * (1 - shown.get()),
  }));

  return (
    <View
      style={styles.ring}
      accessibilityLabel={`Level ${level}, ${Math.round(fraction * 100)}% to the next level`}
    >
      <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.brand.gradientStart} />
            <Stop offset="1" stopColor={colors.brand.gradientEnd} />
          </LinearGradient>
        </Defs>
        <Circle
          cx={RING / 2}
          cy={RING / 2}
          r={RADIUS}
          stroke={colors.surface.selected}
          strokeWidth={STROKE}
          fill="none"
        />
        <AnimatedCircle
          cx={RING / 2}
          cy={RING / 2}
          r={RADIUS}
          stroke={`url(#${id})`}
          strokeWidth={STROKE}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          animatedProps={animatedProps}
          transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
        />
      </Svg>
      <Text style={[Type.label, { color: colors.text.tertiary }]}>Level</Text>
      <Text style={[styles.level, { color: colors.text.primary }]}>
        {level}
      </Text>
    </View>
  );
}

function Chip({
  icon: Icon,
  label,
  highlight = false,
}: {
  icon: typeof Star;
  label: string;
  highlight?: boolean;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: highlight
            ? colors.streak.surface
            : colors.surface.underground,
        },
      ]}
    >
      <Icon
        size={13}
        color={highlight ? colors.streak.text : colors.text.secondary}
        strokeWidth={2.4}
      />
      <Text
        style={[
          styles.chipText,
          { color: highlight ? colors.streak.text : colors.text.secondary },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three + 4,
    gap: Spacing.three + 2,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.four - 4,
  },
  ring: {
    width: RING,
    height: RING,
    alignItems: "center",
    justifyContent: "center",
  },
  level: {
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "800",
    letterSpacing: -1,
  },
  numbers: {
    flex: 1,
    gap: 2,
  },
  xp: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
    letterSpacing: -1,
    fontVariant: ["tabular-nums"],
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.two,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  hype: {
    gap: 3,
  },
});
