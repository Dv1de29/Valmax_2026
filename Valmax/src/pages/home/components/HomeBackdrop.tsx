import { Image } from 'expo-image';
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useColorScheme } from "@/hooks/use-color-scheme";
import { useColors } from "@/hooks/use-colors";

const BACKDROP_IMAGE = require("../../../../assets/images/home-backdrop.jpg");

/**
 * Festival photo backdrop anchored to the top of Home's ScrollView so it scrolls naturally with
 * the cards. Keeps the twilight photo vivid and clear in both Dark and Light Theme while color-
 * grading it into Valmax's indigo-violet palette and dissolving smoothly into
 * `colors.surface.background` below the map card.
 */
export function HomeBackdrop() {
  const colors = useColors();
  const mode = useColorScheme();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const fadeId = `homefade${uid}`;
  const tintId = `hometint${uid}`;
  const isDark = mode === 'dark';

  return (
    <View style={styles.container} pointerEvents="none" aria-hidden>
      <Image
        source={BACKDROP_IMAGE}
        style={[StyleSheet.absoluteFill, styles.photo]}
        contentFit="cover"
        contentPosition="top center"
        cachePolicy="memory-disk"
        transition={0}
        accessibilityIgnoresInvertColors
      />
      <Svg
        width="100%"
        height="100%"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          {/* Subtle Valmax indigo-violet color-grade (keeps the photo clear in both themes) */}
          <RadialGradient id={tintId} cx="50%" cy="22%" r="78%">
            <Stop offset="0" stopColor={colors.brand.gradientStart} stopOpacity={isDark ? 0.16 : 0.12} />
            <Stop offset="0.55" stopColor={colors.festival.night} stopOpacity={isDark ? 0.42 : 0.24} />
            <Stop offset="1" stopColor={colors.surface.background} stopOpacity={isDark ? 0.68 : 0.35} />
          </RadialGradient>

          {/* Smooth vertical dissolution into the page's native surface.background */}
          <LinearGradient id={fadeId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.festival.night} stopOpacity={isDark ? 0.28 : 0.32} />
            <Stop offset="0.32" stopColor={colors.surface.background} stopOpacity={isDark ? 0.12 : 0} />
            <Stop offset="0.68" stopColor={colors.surface.background} stopOpacity={isDark ? 0.72 : 0.72} />
            <Stop offset="1" stopColor={colors.surface.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>

        <Rect width="100%" height="100%" fill={`url(#${tintId})`} />
        <Rect width="100%" height="100%" fill={`url(#${fadeId})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 640,
  },
  photo: {
    opacity: 0.9,
  },
});
