import { type BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { ElevatedButton, IconButton } from '@/ui-components';
import { parseTaskLink } from '@/utils/task-links';

const FRAME_SIZE = 250;

/**
 * In-app QR scanner for tasks. Works in Expo Go (unlike `valmax://` links opened by the phone camera,
 * which need a dev build). A QR task's code opens `TaskSuccessPage`; a player's activity QR opens the
 * staff confirm screen (`StaffClaimPage`). Same screens their deep links open.
 */
export function ScanTaskPage() {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  /** Set on the first task QR, so the camera's repeated callbacks don't open the result twice. */
  const handled = useRef(false);
  const [notATask, setNotATask] = useState(false);

  const onScanned = ({ data }: BarcodeScanningResult) => {
    if (handled.current) return;
    const link = parseTaskLink(data);
    if (!link) {
      setNotATask(true);
      return;
    }
    handled.current = true;
    // A task's QR completes it for me; a player's activity QR opens the staff confirm screen; a hosted
    // battle's QR joins it.
    switch (link.kind) {
      case 'qrTask':
        router.replace(ROUTES.taskQr(link.token));
        break;
      case 'activityClaim':
        router.replace(ROUTES.activityClaim(link.code));
        break;
      case 'battleJoin':
        router.replace(ROUTES.popBattleJoin(link.code));
        break;
    }
  };

  const closeButton = (
    <IconButton
      variant="filled"
      size={44}
      icon={(color) => <X color={color} size={22} />}
      accessibilityLabel="Close"
      onPress={() => router.back()}
    />
  );

  if (!permission) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator color={colors.accent.solid} />
      </ThemedView>
    );
  }

  if (!permission.granted) {
    return (
      <ThemedView style={[styles.container, { paddingTop: insets.top + Spacing.two }]}>
        <View style={styles.topBar}>{closeButton}</View>
        <View style={styles.center}>
          <ThemedText type="subtitle" style={styles.centerText}>
            Scan task QR codes
          </ThemedText>
          <ThemedText themeColor="secondary" style={styles.centerText}>
            Valmax needs the camera to scan the QR codes that complete tasks.
          </ThemedText>
          {permission.canAskAgain ? (
            <ElevatedButton onPress={() => void requestPermission()}>Allow camera</ElevatedButton>
          ) : (
            <ElevatedButton onPress={() => void Linking.openSettings()}>Open settings</ElevatedButton>
          )}
        </View>
      </ThemedView>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={onScanned}
      />
      <View style={[styles.overlay, { paddingTop: insets.top + Spacing.two, paddingBottom: insets.bottom + Spacing.five }]}>
        <View style={styles.topBar}>{closeButton}</View>
        <View style={[styles.frame, { borderColor: colors.accent.solid }]} />
        <View style={[styles.hint, { backgroundColor: colors.surface.top }]}>
          <ThemedText type="smallBold" style={[styles.centerText, notATask && { color: colors.negative.text }]}>
            {notATask ? "That QR code isn't a Valmax task or battle." : 'Point the camera at a task or battle QR code'}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
  },
  topBar: {
    alignSelf: 'stretch',
    flexDirection: 'row',
  },
  frame: {
    width: FRAME_SIZE,
    height: FRAME_SIZE,
    borderWidth: 3,
    borderRadius: 24,
  },
  hint: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 16,
  },
});
