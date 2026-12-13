import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { AppWindow, BellRing, HardDrive, MapIcon, Palette, PartyPopper, QrCode, RotateCcw, Server, Zap } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBeNibiru } from '@/components/benibiru/benibiru-context';
import { useToast } from '@/components/toast/ToastProvider';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { BENIBIRU } from '@/constants/benibiru';
import { Spacing } from '@/constants/theme';
import { ROUTES } from '@/navigation/routes';
import { ApiError } from '@/services/api/api-error';
import { API_URL } from '@/services/api/config';
import { getHealth } from '@/services/api/health.api';
import { persistor, useAppDispatch, useAppSelector } from '@/store';
import { selectCurrentUser, selectIsSignedIn } from '@/store/auth/auth.slice';
import { startDemoSession } from '@/store/auth/auth.thunks';
import { ScreenHeader } from '@/ui-components';

import { SettingRow } from '../components/setting-row';
import { SettingsSection } from '../components/settings-section';

/**
 * Dev-only tools. Reachable only when `__DEV__` (route guarded in `app/_layout.tsx`),
 * from Settings or, signed out, from the Login screen.
 */
export function DeveloperPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  /** `null` signed out: this menu is also reachable from Login. */
  const user = useAppSelector(selectCurrentUser);
  const [healthStatus, setHealthStatus] = useState('Tap to check');
  const [storageStatus, setStorageStatus] = useState<string>();
  const dispatch = useAppDispatch();
  const isSignedIn = useAppSelector(selectIsSignedIn);
  const [openingTabs, setOpeningTabs] = useState(false);
  const beNibiru = useBeNibiru();
  const toast = useToast();

  // The tabs only exist once the signed-in guard has switched, so navigate after the session lands.
  useEffect(() => {
    if (!openingTabs || !isSignedIn) return;
    setOpeningTabs(false);
    router.dismissTo(ROUTES.home);
  }, [openingTabs, isSignedIn, router]);

  const openMainApp = () => {
    if (!isSignedIn) dispatch(startDemoSession());
    setOpeningTabs(true);
  };

  const checkBackend = async () => {
    setHealthStatus('Checking…');
    try {
      const { status } = await getHealth();
      setHealthStatus(status === 'ok' ? 'OK' : status);
    } catch (error) {
      const failure = error instanceof ApiError && error.isNetworkError ? 'Unreachable' : 'Failed';
      setHealthStatus(error instanceof ApiError && error.status ? `${failure} (${error.status})` : failure);
    }
  };

  const clearSavedData = async () => {
    await persistor.purge();
    await AsyncStorage.clear();
    setStorageStatus('Cleared, restart the app');
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Developer" showBack />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
        <SettingsSection title="Features">
          <SettingRow
            icon={(color, size) => <AppWindow color={color} size={size} />}
            label="Open main app (demo tabs)"
            value={isSignedIn ? undefined : 'No backend'}
            onPress={openMainApp}
          />
          <SettingRow
            icon={(color, size) => <MapIcon color={color} size={size} />}
            label="Festival map"
            value="Demo backend"
            onPress={() => router.push(ROUTES.developerMap)}
          />
          {/* The codes come from the API (dev-only endpoint), so only while signed in. */}
          {user && (
            <SettingRow
              icon={(color, size) => <QrCode color={color} size={size} />}
              label="Task QR codes"
              onPress={() => router.push(ROUTES.developerTaskCodes)}
            />
          )}
          {user && (
            <SettingRow
              icon={(color, size) => <PartyPopper color={color} size={size} />}
              label="Activities"
              onPress={() => router.push(ROUTES.developerActivities)}
            />
          )}
          {user && (
            <SettingRow
              icon={(color, size) => <Zap color={color} size={size} />}
              label="Pop battles"
              onPress={() => router.push(ROUTES.developerPopBattles)}
            />
          )}
        </SettingsSection>

        {isSignedIn && (
          <SettingsSection title="BeNibiru">
            <SettingRow icon={(color, size) => <Zap color={color} size={size} />} label="Trigger BeNibiru Now" onPress={beNibiru.triggerNow} />
            <SettingRow
              icon={(color, size) => <BellRing color={color} size={size} />}
              label={`Notify BeNibiru in ${BENIBIRU.demoNotifyMs / 1000}s`}
              onPress={() => beNibiru.notifyIn(BENIBIRU.demoNotifyMs)}
            />
            <SettingRow
              icon={(color, size) => <RotateCcw color={color} size={size} />}
              label="Reset Demo Instants"
              onPress={() => {
                beNibiru.resetDemo();
                toast({ title: 'Demo BeNibiru resetat', message: 'Ciclu nou, Instants necitite, recompensă disponibilă.', tone: 'success' });
              }}
            />
          </SettingsSection>
        )}

        <SettingsSection title="Design">
          <SettingRow
            icon={(color, size) => <Palette color={color} size={size} />}
            label="Colors"
            onPress={() => router.push(ROUTES.developerColors)}
          />
        </SettingsSection>

        <SettingsSection title="Backend">
          <SettingRow
            icon={(color, size) => <Server color={color} size={size} />}
            label="Check connection"
            value={healthStatus}
            onPress={checkBackend}
          />
        </SettingsSection>
        <ThemedText type="small" themeColor="secondary" selectable>
          {API_URL} · {Platform.OS}
        </ThemedText>

        <SettingsSection title="Storage">
          <SettingRow
            icon={(color, size) => <HardDrive color={color} size={size} />}
            label="Clear saved data"
            value={storageStatus}
            onPress={clearSavedData}
          />
        </SettingsSection>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    gap: Spacing.five,
  },
});
