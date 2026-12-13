import { Headphones, Play } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ScreenPadding, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { Card, ElevatedButton, SegmentedControl } from '@/ui-components';

import { HEARING } from '../hearing-strings';

type Listening = 'headphones' | 'speaker';

type HearingSetupProps = {
  headphones: boolean;
  onHeadphonesChange: (headphones: boolean) => void;
  /** How the "before" test was taken, to warn about a different setup on the "after" one. */
  beforeHeadphones: boolean | null;
  isSamplePlaying: boolean;
  onPlaySample: () => void;
  onStart: () => void;
};

/** Getting ready: a quiet spot, headphones or speaker, a sample to set the volume, then start. */
export function HearingSetup({
  headphones,
  onHeadphonesChange,
  beforeHeadphones,
  isSamplePlaying,
  onPlaySample,
  onStart,
}: HearingSetupProps) {
  const colors = useColors();
  const options = [
    { value: 'headphones', label: HEARING.headphones },
    { value: 'speaker', label: HEARING.speaker },
  ] as const;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card>
        <View style={styles.column}>
          <ThemedText themeColor="secondary" style={Type.label}>
            {HEARING.setupTitle}
          </ThemedText>
          {HEARING.setup.map((line, index) => (
            <View key={line} style={styles.bullet}>
              <ThemedText type="smallBold" style={styles.number}>
                {index + 1}
              </ThemedText>
              <ThemedText style={styles.flex}>{line}</ThemedText>
            </View>
          ))}
        </View>
      </Card>

      <View style={styles.column}>
        <ThemedText type="smallBold">{HEARING.listeningLabel}</ThemedText>
        <SegmentedControl<Listening>
          options={options}
          value={headphones ? 'headphones' : 'speaker'}
          onChange={(value) => onHeadphonesChange(value === 'headphones')}
        />
        {beforeHeadphones !== null && beforeHeadphones !== headphones && (
          <ThemedText type="small" style={{ color: colors.caution.text }}>
            {HEARING.setupMismatch(beforeHeadphones)}
          </ThemedText>
        )}
      </View>

      <ElevatedButton
        variant="secondary"
        isFullWidth
        disabled={isSamplePlaying}
        icon={(color) => (headphones ? <Headphones color={color} size={18} /> : <Play color={color} size={18} />)}
        onPress={onPlaySample}>
        {isSamplePlaying ? HEARING.playingSample : HEARING.playSample}
      </ElevatedButton>
      <ElevatedButton isFullWidth disabled={isSamplePlaying} onPress={onStart}>
        {HEARING.startTest}
      </ElevatedButton>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.four,
    paddingHorizontal: ScreenPadding,
    paddingBottom: Spacing.six,
  },
  column: {
    gap: Spacing.three,
  },
  bullet: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  number: {
    width: 20,
    textAlign: 'center',
  },
  flex: {
    flex: 1,
  },
});
