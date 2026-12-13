import { CameraOff, Sparkles } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { PressableScale } from '@/ui-components';

type CameraFallbackProps = {
  canAskPermission: boolean;
  onAskPermission: () => void;
  onDemo: () => void;
};

export function CameraFallback({ canAskPermission, onAskPermission, onDemo }: CameraFallbackProps) {
  const colors = useColors();
  return (
    <View style={styles.container}>
      <View style={[styles.icon, { backgroundColor: colors.festival.glass, borderColor: colors.festival.veil }]}>
        <CameraOff color={colors.festival.cyan} size={30} />
      </View>
      <Text style={[Type.heading, styles.center, { color: colors.festival.onArt }]}>
        {canAskPermission ? 'BeNibiru are nevoie de cameră' : 'Camera nu e disponibilă'}
      </Text>
      <Text style={[Type.body, styles.center, { color: colors.festival.onArtMuted }]}>
        {canAskPermission
          ? 'Permite accesul la cameră ca să faci poza față + spate.'
          : 'Pe web, simulator sau fără permisiune poți genera un BeNibiru demo, ca să continui.'}
      </Text>
      {canAskPermission ? (
        <PressableScale onPress={onAskPermission} style={[styles.button, { backgroundColor: colors.festival.cyan }]} accessibilityRole="button">
          <Text style={[Type.button, { color: colors.festival.night }]}>Permite camera</Text>
        </PressableScale>
      ) : null}
      <PressableScale
        haptic
        onPress={onDemo}
        style={[styles.button, styles.outline, { borderColor: colors.festival.neon, backgroundColor: colors.festival.glass }]}
        accessibilityRole="button">
        <Sparkles color={colors.festival.neon} size={18} />
        <Text style={[Type.button, { color: colors.festival.onArt }]}>Generează BeNibiru demo</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  icon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  button: {
    flexDirection: 'row',
    gap: Spacing.two,
    height: 50,
    minWidth: 260,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: {
    borderWidth: 1.5,
  },
});
