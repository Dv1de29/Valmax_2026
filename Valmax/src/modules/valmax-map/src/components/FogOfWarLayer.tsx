import React, { memo, useEffect, useId } from 'react';
import { Image, Platform } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Image as SvgImage, Mask, RadialGradient, Rect, Stop } from 'react-native-svg';
import { MAP_IMAGES } from '../assets';
import type { MapVariant, RevealCircle } from '../types';

export interface FogOfWarLayerProps {
  /** Canvas size on screen (already locked to the image aspect ratio). Both layers are drawn exactly this size. */
  width: number;
  height: number;
  /** Source image size from nibiru_pins.json (2400 × 1500); circles are in these pixels. */
  imageWidth: number;
  imageHeight: number;
  circles: RevealCircle[];
  variant: MapVariant;
  /** Whole map discovered: the fog fades out completely. */
  cleared?: boolean;
}

/** Web: no native image drag (React Native Web's default, made explicit); `draggable` isn't in the RN Image types. */
const NO_DRAG: object = Platform.OS === 'web' ? { draggable: false } : {};

/**
 * Bump-style fog of war, rendered as two layers with the SAME pixel box (the parent canvas):
 * the neon map as a native <Image> (stays crisp when zoomed) and the fog as an SVG image with an inverse <Mask>
 * of soft radial holes. Returns siblings, so both sit directly in the one canvas container that pans and zooms.
 */
export const FogOfWarLayer = memo(function FogOfWarLayer({ width, height, imageWidth, imageHeight, circles, variant, cleared = false }: FogOfWarLayerProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const maskId = `vxFogMask${uid}`;
  const gradId = `vxReveal${uid}`;
  // explicit pixel size: on web an <Image> otherwise takes the asset's intrinsic 2400×1500 and spills past the fog
  const box = { position: 'absolute' as const, left: 0, top: 0, width, height };

  const fog = useSharedValue(cleared ? 0 : 1);
  useEffect(() => {
    fog.value = withTiming(cleared ? 0 : 1, { duration: 1200, easing: Easing.inOut(Easing.cubic) });
  }, [cleared, fog]);
  const fogStyle = useAnimatedStyle(() => ({ opacity: fog.value }));

  return (
    <>
      <Image {...NO_DRAG} source={MAP_IMAGES[variant]} style={[box, passive]} resizeMode="stretch" fadeDuration={0} />
      <Animated.View style={[box, passive, fogStyle]}>
        <Svg width={width} height={height} viewBox={`0 0 ${imageWidth} ${imageHeight}`} preserveAspectRatio="none" pointerEvents="none">
          <Defs>
            {/* objectBoundingBox units: one gradient serves every circle, whatever its size */}
            <RadialGradient id={gradId} cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
              <Stop offset="0" stopColor="#000000" stopOpacity={1} />
              <Stop offset="0.6" stopColor="#000000" stopOpacity={1} />
              <Stop offset="0.82" stopColor="#000000" stopOpacity={0.55} />
              <Stop offset="1" stopColor="#000000" stopOpacity={0} />
            </RadialGradient>
            {/* white = fog stays, black holes = revealed */}
            <Mask id={maskId} x="0" y="0" width={imageWidth} height={imageHeight} maskUnits="userSpaceOnUse">
              <Rect x="0" y="0" width={imageWidth} height={imageHeight} fill="#FFFFFF" />
              {circles.map((c) => (
                <Circle key={c.id} cx={c.cx} cy={c.cy} r={c.r} fill={`url(#${gradId})`} />
              ))}
            </Mask>
          </Defs>
          <SvgImage
            x="0"
            y="0"
            width={imageWidth}
            height={imageHeight}
            preserveAspectRatio="none"
            href={MAP_IMAGES.fog}
            mask={`url(#${maskId})`}
          />
        </Svg>
      </Animated.View>
    </>
  );
});

/** Map layers never take touches or text selection: drags always reach the pan gesture. */
const passive = { userSelect: 'none' as const, pointerEvents: 'none' as const };
