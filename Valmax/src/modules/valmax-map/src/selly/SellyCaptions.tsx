import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { FONT, VX } from '../theme';
import { BRIEFING_CAPTIONS, CAPTION_KEYWORDS } from './sellyScript';

export interface SellyCaptionsProps {
  position: number;
  dim?: boolean;
}

const LINE_HEIGHT = 20;
const KEYWORD_COLORS = new Map(CAPTION_KEYWORDS.map((k) => [k.word, k.color]));
const KEYWORD_PATTERN = new RegExp(`(${CAPTION_KEYWORDS.map((k) => k.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');

function cueIndexAt(seconds: number): number {
  let index = 0;
  BRIEFING_CAPTIONS.forEach((cue, i) => {
    if (cue.at <= seconds) index = i;
  });
  return index;
}

export const SellyCaptions = memo(function SellyCaptions({ position, dim = false }: SellyCaptionsProps) {
  const index = cueIndexAt(position);
  const parts = BRIEFING_CAPTIONS[index].text.split(KEYWORD_PATTERN).filter(Boolean);

  return (
    <View style={styles.box}>
      <Animated.Text key={index} entering={FadeIn.duration(220)} numberOfLines={3} style={[styles.text, dim && styles.dim]}>
        {parts.map((part, i) => {
          const color = KEYWORD_COLORS.get(part);
          return color ? (
            <Text key={i} style={[styles.keyword, { color, textShadowColor: color }]}>
              {part}
            </Text>
          ) : (
            part
          );
        })}
      </Animated.Text>
    </View>
  );
});

const styles = StyleSheet.create({
  box: { minHeight: LINE_HEIGHT * 2, justifyContent: 'center' },
  text: { color: VX.white, fontSize: 15, lineHeight: LINE_HEIGHT, fontWeight: '800', fontFamily: FONT.body },
  dim: { color: VX.textDim },
  keyword: { fontWeight: '900', textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } },
});
