import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Easing, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToast } from '@/components/toast/ToastProvider';
import { BENIBIRU, BENIBIRU_COPY } from '@/constants/benibiru';
import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { useAppDispatch, useAppSelector } from '@/store';
import { instantViewed, selectFriendInstants, selectViewedInstantIds } from '@/store/benibiru/benibiru.slice';
import { Avatar, IconButton } from '@/ui-components';

import { DualPhotoCard } from './components/DualPhotoCard';
import { ViewOnceProgress } from './components/ViewOnceProgress';
import { formatAgo } from './format-instant-time';

export function BeNibiruInstantViewer({ instantId }: { instantId: string }) {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const toast = useToast();
  const instant = useAppSelector(selectFriendInstants).find((item) => item.id === instantId);
  const viewedIds = useAppSelector(selectViewedInstantIds);
  const [blocked] = useState(() => !instant || viewedIds.includes(instantId));
  const [openedAt] = useState(() => Date.now());
  const progress = useSharedValue(0);

  const close = useCallback(() => (router.canGoBack() ? router.back() : router.replace(ROUTES.friends)), [router]);

  useEffect(() => {
    if (!blocked) return;
    toast({ title: BENIBIRU_COPY.viewedTitle, message: BENIBIRU_COPY.viewedMessage, tone: 'info' });
    close();
  }, [blocked, close, toast]);

  useEffect(() => {
    if (blocked) return;
    progress.set(withTiming(1, { duration: BENIBIRU.viewMs, easing: Easing.linear }));
    const timer = setTimeout(close, BENIBIRU.viewMs);
    return () => {
      clearTimeout(timer);
      dispatch(instantViewed(instantId));
    };
  }, [blocked, close, dispatch, instantId, progress]);

  if (blocked || !instant) return <View style={[styles.container, { backgroundColor: colors.festival.night }]} />;

  return (
    <View style={[styles.container, { backgroundColor: colors.festival.night, paddingTop: insets.top + Spacing.two, paddingBottom: insets.bottom + Spacing.three }]}>
      <StatusBar style="light" />
      <ViewOnceProgress progress={progress} />
      <View style={styles.header}>
        <Avatar name={instant.author.displayName} imageUrl={instant.author.avatarUrl} size={40} />
        <View style={styles.who}>
          <Text style={[Type.subheading, { color: colors.festival.onArt }]} numberOfLines={1}>
            {instant.author.displayName}
          </Text>
          <Text style={[Type.caption, { color: colors.festival.onArtMuted }]}>
            {formatAgo(instant.takenAt, openedAt)} · Instant view-once
          </Text>
        </View>
        <IconButton variant="filled" size={40} icon={(color) => <X color={color} size={20} />} accessibilityLabel="Închide" onPress={close} />
      </View>
      <DualPhotoCard photo={instant} style={styles.card} />
      <Text style={[Type.caption, styles.hint, { color: colors.festival.onArtMuted }]}>
        Atinge poza mică pentru a schimba camerele · se închide după {BENIBIRU.viewMs / 1000}s
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three - 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
  },
  who: {
    flex: 1,
  },
  card: {
    flex: 1,
    borderRadius: Radius.lg,
  },
  hint: {
    textAlign: 'center',
  },
});
