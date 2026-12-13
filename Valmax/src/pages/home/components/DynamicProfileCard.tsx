import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Radius, Spacing, Type } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import { ROUTES } from "@/navigation/routes";
import type {
  PlayerProgressApiResponse,
  WristbandApi,
} from "@/services/api/api.types";
import { PressableScale } from "@/ui-components";

import { useHomeShadow } from "./home-shadow";
import {
  ARCHETYPE_AVATARS,
  resolveProfileArchetype,
} from "./profile-archetype";

const WRISTBANDS: Record<WristbandApi, string> = {
  ROOKIE: "Rookie",
  MAINSTAGE: "Mainstage",
  LEGEND: "Legend",
};

const AVATAR_SIZE = 56;

interface DynamicProfileCardProps {
  progress: PlayerProgressApiResponse;
  displayName: string;
  discoveryPercent: number | null;
  squadSize: number;
  savedSets: number;
  activePrizes: number;
}

/**
 * Dynamic profile archetype card shown on Home between ProgressHero (Level Displayer) and ExploreCard (Map).
 * Displays a lightweight 192x192 archetype portrait cached via expo-image and a solid shop-pink progress bar.
 */
export function DynamicProfileCard({
  progress,
  displayName,
  discoveryPercent,
  squadSize,
  savedSets,
  activePrizes,
}: DynamicProfileCardProps) {
  const colors = useColors();
  const shadow = useHomeShadow("card");
  const router = useRouter();

  const archetype = resolveProfileArchetype({
    progress,
    discoveryPercent,
    squadSize,
    savedSets,
    activePrizes,
  });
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
      accessibilityLabel={`Your archetype: ${archetype.label}. ${archetype.tagline}. Wristband tier ${wristbandLabel}. Open Profile`}
      onPress={() => router.push(ROUTES.profile)}
      haptic
      style={[
        styles.card,
        shadow,
        {
          backgroundColor: colors.surface.top,
          borderColor: colors.border.strong,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.identity}>
          <Text style={[Type.label, { color: colors.text.tertiary }]}>
            Your archetype
          </Text>
          <Text
            style={[styles.archetype, { color: colors.text.primary }]}
            numberOfLines={1}
          >
            {archetype.label}
          </Text>
          <Text
            style={[Type.caption, { color: colors.text.secondary }]}
            numberOfLines={1}
          >
            {displayName
              ? `${displayName} · ${archetype.tagline}`
              : archetype.tagline}
          </Text>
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
          <Image
            source={ARCHETYPE_AVATARS[archetype.id]}
            style={styles.avatarImage}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={0}
            accessibilityIgnoresInvertColors
          />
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
          <View
            style={[
              styles.barFill,
              {
                width: `${Math.round(fraction * 100)}%`,
                backgroundColor: colors.streak.solid,
              },
            ]}
          />
        </View>
      </View>
    </PressableScale>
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
    width: AVATAR_SIZE + 8,
    height: AVATAR_SIZE + 8,
    borderRadius: Radius.md + 4,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: Radius.md,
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
  barFill: {
    height: "100%",
    borderRadius: 4,
  },
});
