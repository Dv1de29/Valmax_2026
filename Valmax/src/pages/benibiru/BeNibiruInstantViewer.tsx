import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { X } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Easing, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToast } from '@/components/toast/ToastProvider';
import { BENIBIRU, BENIBIRU_COPY } from '@/constants/benibiru';
import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { useAppDispatch, useAppSelector } from '@/store';
import { instantViewed, selectFriendInstants, selectViewedInstantIds } from '@/store/benibiru/benibiru.slice';
import { Avatar, IconButton } from '@/ui-components';
import { unopenedQueue } from '@/utils/benibiru-instants';

import { DualPhotoCard } from './components/DualPhotoCard';
import { TapZones } from './components/TapZones';
import { ViewOnceProgress } from './components/ViewOnceProgress';
import { formatAgo } from './format-instant-time';

export function BeNibiruInstantViewer({ instantId }: { instantId: string }) {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const toast = useToast();
  const friends = useAppSelector(selectFriendInstants);
  const viewedIds = useAppSelector(selectViewedInstantIds);
  const [queue] = useState(() => unopenedQueue(friends, viewedIds, instantId));
  const [openedAt] = useState(() => Date.now());
  const [index, setIndex] = useState(0);
  const [run, setRun] = useState(0);
  const progress = useSharedValue(0);
  const current = queue[index];
  const currentRef = useRef(current);
  const closing = useRef(false);
  useEffect(() => {
    currentRef.current = current;
  });

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (router.canGoBack()) router.back();
    else router.replace(ROUTES.friends);
  }, [router]);

  const next = useCallback(() => {
    if (closing.current) return;
    const viewing = queue[index];
    if (viewing) dispatch(instantViewed(viewing.id));
    if (index + 1 < queue.length) setIndex(index + 1);
    else close();
  }, [close, dispatch, index, queue]);

  const restart = useCallback(() => setRun((value) => value + 1), []);

  useEffect(() => {
    if (queue.length > 0) return;
    toast({ title: BENIBIRU_COPY.viewedTitle, message: BENIBIRU_COPY.viewedMessage, tone: 'info' });
    close();
  }, [queue.length, close, toast]);

  useEffect(() => {
    if (!current) return;
    progress.set(withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: BENIBIRU.viewMs, easing: Easing.linear })));
    const timer = setTimeout(next, BENIBIRU.viewMs);
    return () => clearTimeout(timer);
  }, [current, next, progress, run]);

  useEffect(
    () => () => {
      const viewing = currentRef.current;
      if (viewing) dispatch(instantViewed(viewing.id));
    },
    [dispatch],
  );

  if (!current) return <View style={[styles.container, { backgroundColor: colors.festival.night }]} />;

  return (
    <View style={[styles.container, { backgroundColor: colors.festival.night, paddingTop: insets.top + Spacing.two, paddingBottom: insets.bottom + Spacing.three }]}>
      <StatusBar style="light" />
      <ViewOnceProgress count={queue.length} index={index} progress={progress} />
      <View style={styles.header}>
        <Avatar name={current.author.displayName} imageUrl={current.author.avatarUrl} size={40} />
        <View style={styles.who}>
          <Text style={[Type.subheading, { color: colors.festival.onArt }]} numberOfLines={1}>
            {current.author.displayName}
          </Text>
          <Text style={[Type.caption, { color: colors.festival.onArtMuted }]}>
            {formatAgo(current.takenAt, openedAt)} · Instant view-once
          </Text>
        </View>
        <IconButton variant="filled" size={40} icon={(color) => <X color={color} size={20} />} accessibilityLabel="Închide" onPress={close} />
      </View>
      <DualPhotoCard key={current.id} photo={current} style={styles.card} overlay={<TapZones onBack={restart} onNext={next} />} />
      <Text style={[Type.caption, styles.hint, { color: colors.festival.onArtMuted }]}>
        Atinge dreapta pentru următorul · stânga reia · poza mică schimbă camerele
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
