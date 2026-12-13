import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { RESTAURANTS_UI } from '../config';
import { VX } from '../theme';
import { StarPicker } from './RestaurantStars';
import { sheetAccentTones, type SheetPalette } from './sheetPalette';

type RestaurantReviewFormProps = {
  palette: SheetPalette;
  onSubmit: (rating: number, text: string) => void;
  onFocusInput: () => void;
};

export function RestaurantReviewForm({ palette, onSubmit, onFocusInput }: RestaurantReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const tone = sheetAccentTones(palette);

  const submit = () => {
    if (rating === 0) {
      setError('Alege câte stele dai.');
      return;
    }
    if (text.trim().length < RESTAURANTS_UI.reviewMinLength) {
      setError('Scrie câteva cuvinte despre experiența ta.');
      return;
    }
    onSubmit(rating, text.trim());
    setRating(0);
    setText('');
    setError(null);
  };

  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Text style={[styles.title, { color: palette.text }]}>Scrie o recenzie</Text>
      <StarPicker
        value={rating}
        onChange={(stars) => {
          setRating(stars);
          setError(null);
        }}
        emptyColor={palette.textFaint}
      />
      <TextInput
        value={text}
        onChangeText={(value) => {
          setText(value);
          setError(null);
        }}
        onFocus={onFocusInput}
        multiline
        maxLength={RESTAURANTS_UI.reviewMaxLength}
        placeholder="Cum a fost mâncarea, prețul, porția, coada, personalul?"
        placeholderTextColor={palette.textFaint}
        style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
        accessibilityLabel="Textul recenziei"
      />
      {error ? <Text style={[styles.error, { color: tone.coral }]}>{error}</Text> : null}
      <Pressable onPress={submit} style={({ pressed }) => [styles.button, pressed && styles.pressed]} accessibilityRole="button">
        <Text style={styles.buttonText}>Publică recenzia</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 12 },
  title: { fontSize: 17, fontWeight: '700' },
  input: { minHeight: 96, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, textAlignVertical: 'top' },
  error: { fontSize: 13, fontWeight: '600' },
  button: { height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: VX.coral },
  buttonText: { color: VX.obsidian, fontSize: 15, fontWeight: '800' },
  pressed: { opacity: 0.85 },
});
