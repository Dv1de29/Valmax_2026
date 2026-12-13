import { useRouter } from "expo-router";
import { useId } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

import { Radius, Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import { ROUTES } from "@/navigation/routes";
import type {
  PlayerProgressApiResponse,
  WristbandApi,
} from "@/services/api/api.types";
import { PressableScale } from "@/ui-components";

import { useHomeShadow } from "./home-shadow";

const WRISTBANDS: Record<WristbandApi, string> = {
  ROOKIE: "Rookie",
  MAINSTAGE: "Mainstage",
  LEGEND: "Legend",
};

const AVATAR_SIZE = 54;

interface DynamicProfileCardProps {
  progress: PlayerProgressApiResponse;
  displayName: string;
  discoveryPercent: number | null;
  squadSize: number;
}

function resolveArchetype(
  progress: PlayerProgressApiResponse,
  discoveryPercent: number | null,
  squadSize: number,
): string {
  if (progress.wristband === "LEGEND") return "MainstageLegend";
  if (progress.hypeLevel >= 3) return "PartySoul";
  if (discoveryPercent !== null && discoveryPercent >= 40) return "NightScout";
  if (squadSize >= 3) return "SquadCaptain";
  return "PartySoul";
}

/**
 * Dynamic profile archetype card shown on Home between ProgressHero (Level Displayer) and ExploreCard (Map).
 * Matches the calm surface/border/gradient tokens of Home while replacing coins & honor with a lightweight SVG avatar.
 */
export function DynamicProfileCard({
  progress,
  displayName,
  discoveryPercent,
  squadSize,
}: DynamicProfileCardProps) {
  const colors = useColors();
  const shadow = useHomeShadow("card");
  const router = useRouter();
  const barGradId = `bar${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  const archetype = resolveArchetype(progress, discoveryPercent, squadSize);
  const wristbandLabel = WRISTBANDS[progress.wristband];
  const span = progress.nextLevelXp - progress.levelStartXp;
  const fraction =
    span > 0
      ? Math.min(
          1,
          Math.max(0.08, (progress.xp - progress.levelStartXp) / span),
        )
      : 0.08;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Your archetype: ${archetype}. Wristband tier ${wristbandLabel}. Open Profile`}
      onPress={() => router.push(ROUTES.profile)}
      haptic
      style={[styles.card, shadow, { backgroundColor: colors.surface.top, borderColor: colors.border.strong }]}>
      <View style={styles.topRow}>
        <View style={styles.identity}>
          <Text style={[Type.label, { color: colors.text.tertiary }]}>
            Your archetype
          </Text>
          <Text
            style={[styles.archetype, { color: colors.text.primary }]}
            numberOfLines={1}
          >
            {archetype}
          </Text>
          {displayName ? (
            <Text
              style={[Type.caption, { color: colors.text.secondary }]}
              numberOfLines={1}
            >
              {displayName}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            styles.avatarFrame,
            {
              backgroundColor: colors.surface.underground,
              borderColor: colors.border.default,
            },
          ]}
        >
          <MiniFestivalAvatar />
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.tierRow}>
          <Text style={[styles.tierLabel, { color: colors.text.secondary }]}>
            Wristband tier /{" "}
            <Text style={[styles.tierValue, { color: colors.streak.text }]}>
              {wristbandLabel}
            </Text>
          </Text>
        </View>

        <View
          style={[
            styles.barTrack,
            { backgroundColor: colors.surface.selected },
          ]}
        >
          <Svg width="100%" height={8} preserveAspectRatio="none">
            <Defs>
              <LinearGradient id={barGradId} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={colors.brand.gradientStart} />
                <Stop offset="1" stopColor={colors.brand.gradientEnd} />
              </LinearGradient>
            </Defs>
            <Rect
              x={0}
              y={0}
              width={`${Math.round(fraction * 100)}%`}
              height={8}
              rx={4}
              fill={`url(#${barGradId})`}
            />
          </Svg>
        </View>
      </View>
    </PressableScale>
  );
}

/** Lightweight vector festival-goer avatar (pure SVG primitives, zero bitmap overhead). */
function MiniFestivalAvatar() {
  const colors = useColors();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const bgId = `avbg${uid}`;
  const clipId = `avclip${uid}`;

  return (
    <Svg width={AVATAR_SIZE} height={AVATAR_SIZE} viewBox="0 0 56 56">
      <Defs>
        <LinearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={colors.brand.gradientStart} />
          <Stop offset="1" stopColor={colors.brand.gradientEnd} />
        </LinearGradient>
        <ClipPath id={clipId}>
          <Circle cx={28} cy={28} r={26} />
        </ClipPath>
      </Defs>

      <Circle cx={28} cy={28} r={26} fill={`url(#${bgId})`} />
      <G clipPath={`url(#${clipId})`}>
        {/* Subtle horizon bands */}
        <Rect
          x={0}
          y={29}
          width={56}
          height={5}
          fill={colors.surface.top}
          opacity={0.18}
        />
        <Rect
          x={0}
          y={37}
          width={56}
          height={4}
          fill={colors.surface.top}
          opacity={0.14}
        />

        {/* Shoulders */}
        <Path
          d="M10 56 C12 44, 20 40, 28 40 C36 40, 44 44, 46 56 Z"
          fill={colors.festival.night}
        />

        {/* Neck */}
        <Rect
          x={24}
          y={34}
          width={8}
          height={8}
          rx={3}
          fill={colors.avatar.peach}
        />

        {/* Head */}
        <Circle cx={28} cy={24} r={11} fill={colors.avatar.peach} />

        {/* Hair */}
        <Path
          d="M16.5 23 C16.5 14.5, 22 11, 28.5 11 C35 11, 39.5 15, 39.5 22.5 C36.5 18.5, 32.5 17.5, 28 17.5 C23.5 17.5, 19.5 19, 16.5 23 Z"
          fill={colors.festival.night}
        />

        {/* Festival shades */}
        <Rect
          x={19}
          y={21.5}
          width={8}
          height={4.5}
          rx={2}
          fill={colors.festival.night}
        />
        <Rect
          x={29}
          y={21.5}
          width={8}
          height={4.5}
          rx={2}
          fill={colors.festival.night}
        />
        <Rect
          x={26.5}
          y={23}
          width={3}
          height={1.6}
          fill={colors.festival.night}
        />
      </G>
    </Svg>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three + 4,
    gap: Spacing.three + 2,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.three,
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  archetype: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  avatarFrame: {
    width: AVATAR_SIZE + 10,
    height: AVATAR_SIZE + 10,
    borderRadius: Radius.md + 4,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    gap: Spacing.two,
  },
  tierRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tierLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  tierValue: {
    fontWeight: "800",
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
});
