import React, { memo, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, ZoomIn, ZoomOut, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { FONT, VX } from '../theme';
import type { SellyReaction } from './sellyAssets';
import { SellyPortrait } from './SellyPortrait';
import { REACTION_COLORS, REACTION_LINES, SELLY_COPY } from './sellyScript';

export interface SellyBubble {
  kind: SellyReaction;
  id: number;
}

export interface SellyCoPilotProps {
  top: number;
  speaking: boolean;
  bubble: SellyBubble | null;
  label?: string;
  onPress: () => void;
}

const LEFT = 10;
const AVATAR = 52;
const BUBBLE_LEFT = LEFT + AVATAR + 12;
const SHIFT_MS = 220;

export const SellyCoPilot = memo(function SellyCoPilot({ top, speaking, bubble, label = SELLY_COPY.open, onPress }: SellyCoPilotProps) {
  const { width } = useWindowDimensions();
  const color = bubble ? REACTION_COLORS[bubble.kind] : VX.cyan;
  const offset = useSharedValue(top);

  useEffect(() => {
    offset.value = withTiming(top, { duration: SHIFT_MS, easing: Easing.out(Easing.cubic) });
  }, [offset, top]);

  const anchorTop = useAnimatedStyle(() => ({ top: offset.value }));
  const bubbleTop = useAnimatedStyle(() => ({ top: offset.value + 6 }));

  return (
    <>
      <Animated.View entering={ZoomIn.duration(260)} exiting={ZoomOut.duration(180)} style={[styles.anchor, anchorTop]}>
        <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => pressed && styles.pressed}>
          <SellyPortrait size={AVATAR} speaking={speaking} accent={color} />
        </Pressable>
      </Animated.View>

      {bubble ? (
        <Animated.View
          key={bubble.id}
          pointerEvents="none"
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(260)}
          style={[styles.bubble, bubbleTop, { maxWidth: Math.min(320, width - BUBBLE_LEFT - 16), borderColor: color, shadowColor: color }]}
        >
          <View style={[styles.tail, { borderRightColor: color }]} />
          <Text style={styles.text}>{REACTION_LINES[bubble.kind]}</Text>
        </Animated.View>
      ) : null}
    </>
  );
});

const styles = StyleSheet.create({
  anchor: { position: 'absolute', left: LEFT, width: AVATAR, height: AVATAR },
  pressed: { transform: [{ scale: 0.93 }] },
  bubble: {
    position: 'absolute',
    left: BUBBLE_LEFT,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    backgroundColor: 'rgba(13, 10, 26, 0.94)',
    shadowOpacity: 0.6,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  tail: {
    position: 'absolute',
    left: -8,
    top: 13,
    width: 0,
    height: 0,
    borderTopWidth: 6,
    borderBottomWidth: 6,
    borderRightWidth: 8,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
  },
  text: { color: VX.white, fontSize: 12.5, lineHeight: 17, fontWeight: '800', fontFamily: FONT.body },
});
