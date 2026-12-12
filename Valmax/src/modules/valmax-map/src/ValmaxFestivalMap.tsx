import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StatusBar, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { DemoDrawer } from './components/DemoDrawer';
import { FogOfWarLayer } from './components/FogOfWarLayer';
import { MapViewport, type CanvasSize, type MapViewportHandle } from './components/MapViewport';
import { NeonButton } from './components/NeonButton';
import { PinOverlay } from './components/PinOverlay';
import { SecretDropsLayer } from './components/SecretDropsLayer';
import { UnlockBanner } from './components/UnlockBanner';
import { UnlockRipple } from './components/UnlockRipple';
import { ValmaxHud, type HudFilter } from './components/ValmaxHud';
import { VenueBottomSheet, type VenueSheetContent } from './components/VenueBottomSheet';
import { ZOOM } from './config';
import { DEFAULT_MAP_MODEL, buildMapModel } from './data/pins';
import { useValmaxMap, type UnlockMethod } from './hooks/useValmaxMap';
import type { ValmaxMapApi } from './services/apiTypes';
import { FONT, VX, categoryColor } from './theme';
import type { MapPin, MapVariant, NibiruPinsFile, SecretDropDto, SheetTarget, ValmaxVerificationHooks } from './types';

export interface ValmaxFestivalMapProps {
  /** Defaults to the shared client from services/valmaxMapApi.ts (USE_MOCK_API → Local Demo Mode). */
  api?: ValmaxMapApi;
  /** Defaults to the bundled assets/nibiru_pins.json. */
  pinsFile?: NibiruPinsFile;
  /** QR scanner / geofence hooks; without them unlocks succeed instantly (demo). */
  verification?: ValmaxVerificationHooks;
  initialVariant?: MapVariant;
  fit?: 'cover' | 'contain';
  layering?: 'sharp' | 'classic';
  /** Show the DEMO pill + organizer crowd-control drawer. */
  showDemoControls?: boolean;
  /** Pass values from react-native-safe-area-context if you use it. */
  safeAreaInsets?: { top?: number; bottom?: number };
  onPinPress?: (pin: MapPin) => void;
  onDropPress?: (drop: SecretDropDto) => void;
  style?: StyleProp<ViewStyle>;
}

/** Drop-in Valmax festival map: <ValmaxFestivalMap /> */
export function ValmaxFestivalMap({
  api,
  pinsFile,
  verification,
  initialVariant = 'night',
  fit = 'cover',
  layering = 'sharp',
  showDemoControls = true,
  safeAreaInsets,
  onPinPress,
  onDropPress,
  style,
}: ValmaxFestivalMapProps) {
  const model = useMemo(() => (pinsFile ? buildMapModel(pinsFile) : DEFAULT_MAP_MODEL), [pinsFile]);
  const ctl = useValmaxMap({ api, model, verification, initialVariant });
  const scale = useSharedValue(1);
  const viewport = useRef<MapViewportHandle>(null);
  const [zoomedIn, setZoomedIn] = useState(false);
  const [sheet, setSheet] = useState<SheetTarget | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);

  const insets = {
    top: safeAreaInsets?.top ?? (Platform.OS === 'ios' ? 47 : StatusBar.currentHeight ?? 24),
    bottom: safeAreaInsets?.bottom ?? (Platform.OS === 'ios' ? 34 : 12),
  };

  // viewport focus requests coming from the controller (new drop, simulated walk, reset)
  useEffect(() => {
    const f = ctl.focusRequest;
    if (!f) return;
    if (f.kind === 'recenter') viewport.current?.recenter();
    else viewport.current?.focusOn(f.xPercent, f.yPercent, f.zoom);
  }, [ctl.focusRequest]);

  const filters = useMemo<HudFilter[]>(
    () => [
      { key: 'ALL', label: 'ALL' },
      { key: 'QUESTS', label: 'QUESTS', count: ctl.openTaskPinIds.size },
      { key: 'DROPS', label: 'DROPS', count: ctl.activeDrops.length, color: VX.amber },
      ...model.categories.map((c) => ({ key: c, label: c, color: categoryColor(c) })),
    ],
    [model.categories, ctl.openTaskPinIds.size, ctl.activeDrops.length],
  );

  const onPressPin = useCallback(
    (pin: MapPin) => {
      setSheet({ kind: 'pin', pinId: pin.id });
      onPinPress?.(pin);
    },
    [onPinPress],
  );
  const onPressDrop = useCallback(
    (drop: SecretDropDto) => {
      setSheet({ kind: 'drop', dropId: drop.id });
      onDropPress?.(drop);
    },
    [onDropPress],
  );

  const sheetContent = useMemo<VenueSheetContent | null>(() => {
    if (!sheet) return null;
    if (sheet.kind === 'pin') {
      const pin = model.pinById[sheet.pinId];
      if (!pin) return null;
      return {
        kind: 'pin',
        pin,
        tasks: ctl.tasksByPin[pin.id] ?? [],
        discovered: ctl.discoveredPinIds.has(pin.id),
        unlocked: ctl.unlockedPinIds.has(pin.id),
      };
    }
    const drop = ctl.drops.find((d) => d.id === sheet.dropId);
    return drop ? { kind: 'drop', drop } : null;
  }, [sheet, model, ctl.tasksByPin, ctl.discoveredPinIds, ctl.unlockedPinIds, ctl.drops]);

  const { unlockPin, collectDrop, claimTask, completeTask } = ctl.actions;
  const onUnlock = useCallback((pinId: string, method: UnlockMethod) => void unlockPin(pinId, method), [unlockPin]);
  const onCollect = useCallback(
    async (dropId: string, method: UnlockMethod) => {
      const ok = await collectDrop(dropId, method);
      if (ok) setSheet(null);
    },
    [collectDrop],
  );
  const onClaim = useCallback((id: string) => void claimTask(id), [claimTask]);
  const onComplete = useCallback((id: string) => void completeTask(id), [completeTask]);
  const closeSheet = useCallback(() => setSheet(null), []);
  const toggleVariant = useCallback(() => ctl.setVariant(ctl.variant === 'night' ? 'day' : 'night'), [ctl]);

  const selectedPinId = sheet?.kind === 'pin' ? sheet.pinId : null;
  const selectedDropId = sheet?.kind === 'drop' ? sheet.dropId : null;
  const showDrops = ctl.filter === 'ALL' || ctl.filter === 'DROPS' || ctl.filter === 'QUESTS';

  const renderCanvas = (size: CanvasSize) => (
    <>
      <FogOfWarLayer
        width={size.width}
        height={size.height}
        imageWidth={model.width}
        imageHeight={model.height}
        circles={ctl.revealCircles}
        variant={ctl.variant}
        layering={layering}
      />
      {ctl.ripples.map((r) => (
        <UnlockRipple key={r.id} ripple={r} canvasWidth={size.width} canvasHeight={size.height} imageWidth={model.width} onDone={ctl.removeRipple} />
      ))}
      <PinOverlay
        pins={model.pins}
        scale={scale}
        canvasWidth={size.width}
        canvasHeight={size.height}
        discoveredPinIds={ctl.discoveredPinIds}
        unlockedPinIds={ctl.unlockedPinIds}
        openTaskPinIds={ctl.openTaskPinIds}
        selectedPinId={selectedPinId}
        filter={ctl.filter}
        zoomedIn={zoomedIn}
        onPressPin={onPressPin}
      />
      {showDrops ? (
        <SecretDropsLayer
          drops={ctl.activeDrops}
          scale={scale}
          canvasWidth={size.width}
          canvasHeight={size.height}
          selectedDropId={selectedDropId}
          onPressDrop={onPressDrop}
        />
      ) : null}
    </>
  );

  const banner = ctl.banners[0];

  return (
    <GestureHandlerRootView style={[styles.root, style]}>
      <MapViewport
        ref={viewport}
        aspectRatio={model.aspectRatio}
        scale={scale}
        fit={fit}
        zoomThreshold={ZOOM.secondaryPinsAt}
        onZoomThresholdChange={setZoomedIn}
        controlsStyle={{ bottom: insets.bottom + 24 }}
        renderCanvas={renderCanvas}
      />

      <ValmaxHud
        topInset={insets.top}
        discoveredPercent={ctl.discoveredPercent}
        totalXp={ctl.totalXp}
        variant={ctl.variant}
        onToggleVariant={toggleVariant}
        filters={filters}
        filter={ctl.filter}
        onFilter={ctl.setFilter}
        showDemo={showDemoControls}
        demoActive={demoOpen}
        onDemoPress={() => setDemoOpen((v) => !v)}
        apiMode={ctl.apiMode}
      />

      {banner ? <UnlockBanner key={banner.id} banner={banner} top={insets.top + 150} onDone={ctl.dismissBanner} /> : null}

      <VenueBottomSheet
        content={sheetContent}
        bottomInset={insets.bottom}
        busyKey={ctl.busyKey}
        instantUnlock={ctl.instantUnlock}
        hasQrHook={ctl.hasQrHook}
        hasProximityHook={ctl.hasProximityHook}
        onClose={closeSheet}
        onUnlock={onUnlock}
        onClaimTask={onClaim}
        onCompleteTask={onComplete}
        onCollectDrop={onCollect}
      />

      {showDemoControls ? (
        <DemoDrawer
          visible={demoOpen}
          topInset={insets.top}
          bottomInset={insets.bottom}
          busyKey={ctl.busyKey}
          instantUnlock={ctl.instantUnlock}
          onToggleInstantUnlock={ctl.setInstantUnlock}
          onSpawnBottleneck={() => {
            setDemoOpen(false);
            void ctl.actions.spawnBottleneckDrop();
          }}
          onSimulateWalk={() => void ctl.actions.simulateWalk()}
          onResetFog={() => {
            setSheet(null);
            void ctl.actions.resetFog();
          }}
          onClose={() => setDemoOpen(false)}
          stats={{
            discoveredPercent: ctl.discoveredPercent,
            unlocked: ctl.unlockedPinIds.size,
            totalPins: model.pins.length,
            activeDrops: ctl.activeDrops.length,
            totalXp: ctl.totalXp,
          }}
          apiMode={ctl.apiMode}
        />
      ) : null}

      {!ctl.ready ? (
        <View style={styles.overlay}>
          {ctl.error ? (
            <>
              <Text style={styles.overlayTitle}>MAP OFFLINE</Text>
              <Text style={styles.overlayText}>{ctl.error}</Text>
              <NeonButton label="RETRY" onPress={() => void ctl.actions.refresh()} style={styles.retry} />
            </>
          ) : (
            <>
              <ActivityIndicator color={VX.magenta} size="large" />
              <Text style={styles.overlayTitle}>LOADING COSTINEȘTI…</Text>
            </>
          )}
        </View>
      ) : null}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: VX.obsidian },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(10, 8, 20, 0.82)', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  overlayTitle: { color: VX.white, fontSize: 18, fontWeight: '900', fontStyle: 'italic', letterSpacing: 2, fontFamily: FONT.display },
  overlayText: { color: VX.textDim, fontSize: 13, textAlign: 'center', fontFamily: FONT.body },
  retry: { minWidth: 160 },
});
