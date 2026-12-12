import React, { memo, useId } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Image as SvgImage, Mask, RadialGradient, Rect, Stop } from 'react-native-svg';
import { MAP_IMAGES } from '../assets';
import type { MapVariant, RevealCircle } from '../types';

export interface FogOfWarLayerProps {
  /** Canvas size on screen (already locked to the image aspect ratio). */
  width: number;
  height: number;
  /** Source image size from nibiru_pins.json (2400 × 1500); circles are in these pixels. */
  imageWidth: number;
  imageHeight: number;
  circles: RevealCircle[];
  variant: MapVariant;
  /**
   * 'classic': fog image is the base, the neon map is drawn on top through an SVG <Mask> of soft radial reveals.
   * 'sharp' (default): identical composite, but the neon map is the native base image and the fog is the masked
   *  SVG layer (inverse mask). Native images stay crisp at 4x zoom; SVG layers are rasterised at 1x.
   */
  layering?: 'sharp' | 'classic';
}

/** Bump-style fog of war: greyed festival grounds with soft neon holes around every unlocked zone. */
export const FogOfWarLayer = memo(function FogOfWarLayer({
  width,
  height,
  imageWidth,
  imageHeight,
  circles,
  variant,
  layering = 'sharp',
}: FogOfWarLayerProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const maskId = `vxFogMask${uid}`;
  const gradId = `vxReveal${uid}`;
  const sharp = layering === 'sharp';
  const colorSrc = MAP_IMAGES[variant];
  const fogSrc = MAP_IMAGES.fog;
  // sharp: mask shows FOG (white everywhere, black holes); classic: mask shows COLOUR (black, white reveals)
  const holeColor = sharp ? '#000000' : '#FFFFFF';
  const baseColor = sharp ? '#FFFFFF' : '#000000';

  return (
    <View style={{ width, height }} pointerEvents="none">
      <Image source={sharp ? colorSrc : fogSrc} style={StyleSheet.absoluteFill} resizeMode="stretch" fadeDuration={0} />
      <Svg
        width={width}
        height={height}
        viewBox={`0 0 ${imageWidth} ${imageHeight}`}
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          {/* objectBoundingBox units: one gradient serves every circle, whatever its size */}
          <RadialGradient id={gradId} cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
            <Stop offset="0" stopColor={holeColor} stopOpacity={1} />
            <Stop offset="0.6" stopColor={holeColor} stopOpacity={1} />
            <Stop offset="0.82" stopColor={holeColor} stopOpacity={0.55} />
            <Stop offset="1" stopColor={holeColor} stopOpacity={0} />
          </RadialGradient>
          <Mask id={maskId} x="0" y="0" width={imageWidth} height={imageHeight} maskUnits="userSpaceOnUse">
            <Rect x="0" y="0" width={imageWidth} height={imageHeight} fill={baseColor} />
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
          href={sharp ? fogSrc : colorSrc}
          mask={`url(#${maskId})`}
        />
      </Svg>
    </View>
  );
});
