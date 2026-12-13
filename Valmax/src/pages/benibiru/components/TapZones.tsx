import { Pressable, StyleSheet, View } from 'react-native';

type TapZonesProps = {
  onBack: () => void;
  onNext: () => void;
};

export function TapZones({ onBack, onNext }: TapZonesProps) {
  return (
    <View style={styles.zones} pointerEvents="box-none">
      <Pressable onPress={onBack} style={styles.back} accessibilityRole="button" accessibilityLabel="Reia Instantul" />
      <Pressable onPress={onNext} style={styles.next} accessibilityRole="button" accessibilityLabel="Următorul Instant" />
    </View>
  );
}

const styles = StyleSheet.create({
  zones: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
  },
  back: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '35%',
  },
  next: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '65%',
  },
});
