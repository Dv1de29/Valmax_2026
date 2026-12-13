import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Sparkles, X, Zap } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBeNibiru } from '@/components/benibiru/benibiru-context';
import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { formatMinutesSeconds, useCountdown } from '@/hooks/use-countdown';
import { ROUTES } from '@/navigation/routes';
import { useAppSelector } from '@/store';
import { selectHasActiveInstant, selectMyInstant } from '@/store/benibiru/benibiru.slice';
import type { DualPhoto, MyInstant } from '@/store/benibiru/benibiru.types';
import { demoDualPhoto } from '@/store/benibiru/demo-instants';
import { IconButton, PressableScale } from '@/ui-components';

import { CameraFallback } from './components/CameraFallback';
import { CapturePreview } from './components/CapturePreview';
import { FlipPill } from './components/FlipPill';
import { useDualCapture } from './use-dual-capture';

export function BeNibiruCaptureModal() {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { publish, liveDeadline } = useBeNibiru();
  const mine = useAppSelector(selectMyInstant);
  const hasActive = useAppSelector(selectHasActiveInstant);
  const [result, setResult] = useState<{ instant: MyInstant; fresh: boolean } | null>(() => (hasActive && mine ? { instant: mine, fresh: false } : null));
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraFailed, setCameraFailed] = useState(false);
  const askedPermission = useRef(false);
  const camera = useRef<CameraView>(null);
  const { facing, phase, capture, onCameraReady } = useDualCapture(camera);
  const secondsLeft = useCountdown(liveDeadline !== null && !result ? new Date(liveDeadline).toISOString() : null);
  const busy = phase !== 'idle';

  useEffect(() => {
    if (!permission || permission.granted || !permission.canAskAgain || askedPermission.current) return;
    askedPermission.current = true;
    void requestPermission();
  }, [permission, requestPermission]);

  const close = () => (router.canGoBack() ? router.back() : router.replace(ROUTES.friends));
  const finish = (photo: DualPhoto) => setResult({ instant: publish(photo), fresh: true });
  const onShutter = async () => {
    if (!busy) finish(await capture());
  };
  const onDemo = () => finish(demoDualPhoto(Date.now()));

  const cameraUsable = permission?.granted === true && !cameraFailed;

  return (
    <View style={[styles.container, { backgroundColor: colors.festival.night }]}>
      <StatusBar style="light" />
      {!result && cameraUsable ? (
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing={facing}
          animateShutter={false}
          onCameraReady={onCameraReady}
          onMountError={() => setCameraFailed(true)}
        />
      ) : null}

      <View style={[styles.layout, { paddingTop: insets.top + Spacing.two, paddingBottom: insets.bottom + Spacing.three }]}>
        <View style={styles.topBar}>
          <IconButton variant="filled" size={40} icon={(color) => <X color={color} size={20} />} accessibilityLabel="Închide" onPress={close} />
          <View style={[styles.title, { backgroundColor: colors.festival.glass }]}>
            <Zap color={colors.festival.cyan} fill={colors.festival.cyan} size={16} />
            <Text style={[styles.titleText, { color: colors.festival.onArt }]}>BeNibiru</Text>
          </View>
          <View style={[styles.timer, secondsLeft !== null && { backgroundColor: colors.festival.glass }]}>
            {secondsLeft !== null ? (
              <Text style={[styles.timerText, { color: colors.festival.neon }]}>{formatMinutesSeconds(secondsLeft)}</Text>
            ) : null}
          </View>
        </View>

        {result ? (
          <CapturePreview instant={result.instant} fresh={result.fresh} onDone={close} />
        ) : !permission ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.festival.cyan} />
          </View>
        ) : !cameraUsable ? (
          <CameraFallback canAskPermission={!permission.granted && permission.canAskAgain} onAskPermission={() => void requestPermission()} onDemo={onDemo} />
        ) : (
          <>
            <View style={styles.center}>{phase === 'flipping' || phase === 'front' ? <FlipPill /> : null}</View>
            <View style={styles.controls}>
              <View style={styles.side} />
              <PressableScale
                haptic
                onPress={onShutter}
                disabled={busy}
                pressedScale={0.92}
                style={[styles.shutter, { borderColor: colors.festival.onArt }]}
                accessibilityRole="button"
                accessibilityLabel="Fă poza">
                <View style={[styles.shutterCore, { backgroundColor: busy ? colors.festival.veil : colors.festival.onArt }]}>
                  {busy ? <ActivityIndicator color={colors.festival.night} /> : null}
                </View>
              </PressableScale>
              <View style={styles.side}>
                {busy ? null : (
                  <PressableScale onPress={onDemo} style={[styles.demo, { backgroundColor: colors.festival.glass }]} accessibilityRole="button" accessibilityLabel="Poză demo">
                    <Sparkles color={colors.festival.neon} size={18} />
                    <Text style={[styles.demoText, { color: colors.festival.onArt }]}>Demo</Text>
                  </PressableScale>
                )}
              </View>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const SHUTTER = 82;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  layout: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: Spacing.three - 2,
    borderRadius: Radius.pill,
  },
  titleText: {
    ...Type.subheading,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  timer: {
    minWidth: 64,
    height: 36,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    fontSize: 16,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  side: {
    width: 88,
    alignItems: 'center',
  },
  shutter: {
    width: SHUTTER,
    height: SHUTTER,
    borderRadius: SHUTTER / 2,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterCore: {
    width: SHUTTER - 20,
    height: SHUTTER - 20,
    borderRadius: (SHUTTER - 20) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: Spacing.three - 4,
    borderRadius: Radius.pill,
  },
  demoText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
