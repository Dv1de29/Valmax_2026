import { useRouter } from 'expo-router';
import { ChevronRight, CircleCheck, Zap } from 'lucide-react-native';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useBeNibiru } from '@/components/benibiru/benibiru-context';
import { useToast } from '@/components/toast/ToastProvider';
import { BENIBIRU_COPY } from '@/constants/benibiru';
import { Radius, ScreenPadding, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { useAppSelector } from '@/store';
import { selectFriendInstants, selectHasActiveInstant, selectViewedInstantIds } from '@/store/benibiru/benibiru.slice';
import type { FriendInstant } from '@/store/benibiru/benibiru.types';
import { PressableScale, SectionHeader } from '@/ui-components';

import { InstantBubble } from './InstantBubble';

export function BeNibiruInstants() {
  const router = useRouter();
  const colors = useColors();
  const toast = useToast();
  const { openCapture } = useBeNibiru();
  const friends = useAppSelector(selectFriendInstants);
  const viewedIds = useAppSelector(selectViewedInstantIds);
  const active = useAppSelector(selectHasActiveInstant);

  const ordered = useMemo(
    () => [...friends].sort((a, b) => Number(viewedIds.includes(a.id)) - Number(viewedIds.includes(b.id)) || b.takenAt - a.takenAt),
    [friends, viewedIds],
  );

  const open = (instant: FriendInstant) => {
    if (viewedIds.includes(instant.id)) {
      toast({ title: BENIBIRU_COPY.viewedTitle, message: BENIBIRU_COPY.viewedMessage, tone: 'info' });
      return;
    }
    router.push(ROUTES.beNibiruInstant(instant.id));
  };

  return (
    <View style={styles.section}>
      <SectionHeader eyebrow="Doar pentru prieteni · view-once" title="BeNibiru Instants" />
      <PressableScale
        haptic
        onPress={openCapture}
        style={[styles.status, { backgroundColor: active ? colors.positive.surface : colors.accent.solid }]}
        accessibilityRole="button">
        {active ? <CircleCheck color={colors.positive.text} size={18} /> : <Zap color={colors.accent.onSolid} fill={colors.accent.onSolid} size={18} />}
        <Text style={[Type.button, styles.statusText, { color: active ? colors.positive.text : colors.accent.onSolid }]} numberOfLines={1}>
          {active ? 'BeNibiru-ul tău e activ pentru prieteni' : 'Fă BeNibiru'}
        </Text>
        <ChevronRight color={active ? colors.positive.text : colors.accent.onSolid} size={18} />
      </PressableScale>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
        {ordered.map((instant) => (
          <InstantBubble key={instant.id} instant={instant} viewed={viewedIds.includes(instant.id)} onPress={() => open(instant)} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.three - 4,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    height: 48,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
  },
  statusText: {
    flex: 1,
  },
  scroll: {
    marginHorizontal: -ScreenPadding,
  },
  row: {
    paddingHorizontal: ScreenPadding - 6,
    paddingVertical: Spacing.one,
  },
});
