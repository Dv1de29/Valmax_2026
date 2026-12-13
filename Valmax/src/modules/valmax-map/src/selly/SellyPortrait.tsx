import React, { memo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { FONT, VX } from '../theme';
import { SELLY_AVATAR } from './sellyAssets';

export interface SellyPortraitProps {
  size: number;
  speaking?: boolean;
  accent?: string;
}

const BORDER = 2;
const PHOTO_INSET = BORDER - 0.5;

function circle(size: number, inset = 0) {
  return { left: inset, top: inset, width: size, height: size, borderRadius: size / 2 };
}

export const SellyPortrait = memo(function SellyPortrait({ size, speaking = false, accent = VX.cyan }: SellyPortraitProps) {
  return (
    <View style={[styles.frame, { width: size, height: size, borderRadius: size / 2 }, speaking && [styles.glow, { shadowColor: accent }]]}>
      {SELLY_AVATAR ? (
        <Image source={SELLY_AVATAR} resizeMode="cover" style={[styles.layer, circle(size - PHOTO_INSET * 2, PHOTO_INSET)]} accessibilityIgnoresInvertColors />
      ) : (
        <View style={[styles.layer, styles.initials, circle(size)]}>
          <Text style={[styles.initialsText, { fontSize: size * 0.44 }]}>S</Text>
        </View>
      )}
      <View pointerEvents="none" style={[styles.layer, styles.ring, circle(size), { borderColor: accent }]} />
    </View>
  );
});

const styles = StyleSheet.create({
  frame: { backgroundColor: VX.obsidian },
  glow: { shadowOpacity: 0.55, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  layer: { position: 'absolute' },
  ring: { borderWidth: BORDER },
  initials: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255, 46, 147, 0.24)' },
  initialsText: {
    color: VX.white,
    fontWeight: '900',
    fontStyle: 'italic',
    fontFamily: FONT.display,
    textShadowColor: VX.magenta,
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 0 },
  },
});
