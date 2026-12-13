import { UtensilsCrossed } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StatusBar, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { DemoDrawer } from './components/DemoDrawer';
import { FogOfWarLayer } from './components/FogOfWarLayer';
import type { MapCamera } from './components/mapCamera';
import { MapViewport, type CanvasSize, type MapFit, type MapPressEvent, type MapViewportHandle } from './components/MapViewport';
import { NeonButton } from './components/NeonButton';
import { PinOverlay, isPinVisible } from './components/PinOverlay';
import { PlayerDot } from './components/PlayerDot';
import { RESTAURANT_MARKER_LIFT, RestaurantMarkersLayer } from './components/RestaurantMarkersLayer';
import { RestaurantModePill } from './components/RestaurantModePill';
import { RestaurantSheet } from './components/RestaurantSheet';
import { SecretDropsLayer } from './components/SecretDropsLayer';
import { UnlockBanner } from './components/UnlockBanner';
import { UnlockRipple } from './components/UnlockRipple';
import { ValmaxHud, hudClearance, type HudFilter } from './components/ValmaxHud';
import type { SheetPalette } from './components/sheetPalette';
import { VenueBottomSheet, type VenueSheetContent } from './components/VenueBottomSheet';
import { ENTRANCE_PIN_ID, GPS, RESTAURANT_FILTER, ZOOM } from './config';
import { DEFAULT_MAP_MODEL, buildMapModel } from './data/pins';
import { useFestivalLocation } from './hooks/useFestivalLocation';
import { useRestaurantMode } from './hooks/useRestaurantMode';
import { useValmaxMap } from './hooks/useValmaxMap';
import type { Point } from './logic/geometry';
import { pickNextZone } from './logic/reveal';
import type { SellyReaction } from './selly/sellyAssets';
import { SellyHost, type SellyHostHandle } from './selly/SellyHost';
import { SellySpotlight } from './selly/SellySpotlight';
import { buildConciergeContext } from './selly/conciergeContext';
import { SellyLiveSheet } from './selly/SellyLiveSheet';
import { SellyPlanPill, SellyRouteBeacons, SellyRouteLine } from './selly/SellyRoute';
import { useSellyLive } from './selly/useSellyLive';
import { useSellyPlan } from './selly/useSellyPlan';
import { useSellyStage } from './selly/useSellyStage';
import type { ConciergeStop, HostConciergeContext, ValmaxMapAi } from './services/aiTypes';
import type { ValmaxMapApi } from './services/apiTypes';
import { FONT, VX, categoryColor } from './theme';
import type { FestivalTaskDto, MapDemoActionGroup, MapPin, MapVariantMode, NibiruPinsFile, SecretDropDto, SheetTarget } from './types';
import { metersBetweenPx } from './utils/gpsCalibration';

export interface ValmaxFestivalMapProps {
  /** Defaults to the shared client from services/valmaxMapApi.ts (USE_MOCK_API → Local Demo Mode). */
  api?: ValmaxMapApi;
  /** Defaults to the bundled assets/nibiru_pins.json. */
  pinsFile?: NibiruPinsFile;
  initialVariant?: MapVariantMode;
  /** auto (default): full-bleed cover on portrait phones, the whole festival below the HUD on wide screens. */
  fit?: MapFit;
  /** Show the DEMO pill + organizer crowd-control drawer. */
  showDemoControls?: boolean;
  demoActions?: MapDemoActionGroup;
  /** Pass values from react-native-safe-area-context if you use it. */
  safeAreaInsets?: { top?: number; bottom?: number };
  /** Floating UI over the bottom of the map, above the safe area (e.g. a floating tab bar's height + gaps). */
  bottomOverlay?: number;
  active?: boolean;
  onPinPress?: (pin: MapPin) => void;
  /** Tasks with an `actionLabel` show one button calling this (the host app runs the task), instead of Claim / Complete. */
  onOpenTask?: (task: FestivalTaskDto) => void;
  /** Change it to reload the map state from the API (e.g. when the screen regains focus). */
  refreshSignal?: number;
  onDropPress?: (drop: SecretDropDto) => void;
  /**
   * The host app's own quest list for a pin, shown in its sheet instead of the built-in task cards (so the
   * map shows the same quests as the app's quest board). To navigate from it, call `leave(go)`: it closes the
   * sheet, then runs `go` once it's gone.
   */
  renderPinQuests?: (pin: MapPin, leave: (go: () => void) => void) => React.ReactNode;
  /** Solid colours of the venue / package sheet, e.g. from the host app's light or dark theme. */
  sheetPalette?: SheetPalette;
  ai?: ValmaxMapAi;
  hostContext?: HostConciergeContext;
  focusPin?: { pinId: string; key: string | number } | null;
  style?: StyleProp<ViewStyle>;
}

/** How long the venue sheet takes to slide away before a task's screen opens. */
const SHEET_CLOSE_MS = 300;

/** `focusPin`: the zoom it glides to (past `ZOOM.secondaryPinsAt`, so every pin shows), and the waits. */
const PIN_FOCUS_ZOOM = 2.4;
/** Lets the map lay out first (e.g. right after its tab opens), so the glide lands on the pin. */
const PIN_FOCUS_DELAY_MS = 350;
/** The sheet opens once the glide has mostly finished, so the pin is seen first. */
const PIN_FOCUS_SHEET_MS = 450;

/** On-screen radius (px) around a marker where a Walk Mode tap opens the marker instead of walking. */
const MARKER_HIT_PX = 22;
const RESTAURANT_HIT_PX = 30;

/** Drop-in Valmax festival map: <ValmaxFestivalMap /> */
export function ValmaxFestivalMap({
  api,
  pinsFile,
  initialVariant = 'auto',
  fit = 'auto',
  showDemoControls = true,
  demoActions,
  safeAreaInsets,
  bottomOverlay = 0,
  active = true,
  onPinPress,
  onOpenTask,
  refreshSignal,
  onDropPress,
  renderPinQuests,
  sheetPalette,
  ai,
  hostContext,
  focusPin,
  style,
}: ValmaxFestivalMapProps) {
  const model = useMemo(() => (pinsFile ? buildMapModel(pinsFile) : DEFAULT_MAP_MODEL), [pinsFile]);
  const ctl = useValmaxMap({ api, model, initialVariant });
  const { refresh } = ctl.actions;
  const firstRefreshSignal = useRef(refreshSignal);
  useEffect(() => {
    // The first load already happens on mount; only later changes reload.
    if (refreshSignal === firstRefreshSignal.current) return;
    firstRefreshSignal.current = refreshSignal;
    void refresh();
  }, [refreshSignal, refresh]);
  const scale = useSharedValue(1);
  const viewport = useRef<MapViewportHandle>(null);
  const selly = useRef<SellyHostHandle>(null);
  /** Settled zoom: React only learns it when a zoom ends (pins and labels follow it), never mid-pinch. */
  const [zoom, setZoom] = useState(1);
  const zoomedIn = zoom >= ZOOM.secondaryPinsAt;
  const [sheet, setSheet] = useState<SheetTarget | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [walkMode, setWalkMode] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const closeVenueSheet = useCallback(() => setSheet(null), []);
  const focusMapOn = useCallback((xPercent: number, yPercent: number, zoomTo: number) => viewport.current?.focusOn(xPercent, yPercent, zoomTo), []);
  const restaurants = useRestaurantMode({ filter: ctl.filter, setFilter: ctl.setFilter, focusOn: focusMapOn, onEnter: closeVenueSheet });
  const { active: restaurantMode, open: openRestaurant } = restaurants;
  const restaurantInsights = restaurants.reviews.insights;
  const restaurantCount = restaurantInsights.length;

  const start = useMemo<Point>(() => {
    const entrance = model.pinById[ENTRANCE_PIN_ID] ?? model.pins[0];
    return entrance ? { x: entrance.groundX, y: entrance.groundY } : { x: model.width / 2, y: model.height / 2 };
  }, [model]);
  const player = useFestivalLocation({ model, start, walkMode, onFix: ctl.actions.explore });

  const insets = {
    top: safeAreaInsets?.top ?? (Platform.OS === 'ios' ? 47 : StatusBar.currentHeight ?? 24),
    bottom: safeAreaInsets?.bottom ?? (Platform.OS === 'ios' ? 34 : 12),
  };
  // what the floating UI covers: the map can always be dragged out from under it
  const hudClear = hudClearance(insets.top, filtersOpen);
  const viewportTop = hudClearance(insets.top, true);
  const bottomClear = insets.bottom + bottomOverlay;
  const controlsBottom = bottomClear + 16;

  // the host asked to show a pin ("Show on map"): glide there, then open its sheet; once per key
  const focusedPinKey = useRef<string | number | null>(null);
  useEffect(() => {
    if (!focusPin || !active || focusPin.key === focusedPinKey.current) return;
    const pin = model.pinById[focusPin.pinId];
    if (!pin) return;
    const glide = setTimeout(() => viewport.current?.focusOn(pin.xPercent, pin.yPercent, PIN_FOCUS_ZOOM), PIN_FOCUS_DELAY_MS);
    // Marked done only once it ran: a re-run cancels the timers above and starts them again.
    const open = setTimeout(() => {
      focusedPinKey.current = focusPin.key;
      setSheet({ kind: 'pin', pinId: pin.id });
    }, PIN_FOCUS_DELAY_MS + PIN_FOCUS_SHEET_MS);
    return () => {
      clearTimeout(glide);
      clearTimeout(open);
    };
  }, [focusPin, active, model]);

  // viewport focus requests coming from the controller (new drop, reset)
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
      {
        key: RESTAURANT_FILTER,
        label: RESTAURANT_FILTER,
        count: restaurantCount,
        color: VX.coral,
        emphasis: true,
        icon: (color: string) => <UtensilsCrossed size={13} color={color} strokeWidth={2.6} />,
      },
      ...model.categories.map((c) => ({ key: c, label: c, color: categoryColor(c) })),
    ],
    [model.categories, ctl.openTaskPinIds.size, ctl.activeDrops.length, restaurantCount],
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

  const selectedPinId = sheet?.kind === 'pin' ? sheet.pinId : null;
  const selectedDropId = sheet?.kind === 'drop' ? sheet.dropId : null;
  const showDrops = ctl.filter === 'ALL' || ctl.filter === 'DROPS' || ctl.filter === 'QUESTS';

  const { walkTo, teleport, getPosition } = player;
  const stage = useSellyStage({
    model,
    unlockedPinIds: ctl.unlockedPinIds,
    discoveredPinIds: ctl.discoveredPinIds,
    drops: ctl.drops,
    discoveredPercent: ctl.discoveredPercent,
    getPosition,
    viewport,
    scale,
  });
  const onUserGesture = useCallback(() => selly.current?.yieldCamera(), []);
  /** The map opens on the player, and Recenter returns to them. */
  const homeTarget = useCallback(() => {
    const p = getPosition();
    return { xPercent: (100 * p.x) / model.width, yPercent: (100 * p.y) / model.height };
  }, [getPosition, model]);
  const onZoomEnd = useCallback((s: number) => setZoom(Math.round(s * 100) / 100), []);
  const percentToPx = useCallback((xPercent: number, yPercent: number): Point => ({ x: (xPercent / 100) * model.width, y: (yPercent / 100) * model.height }), [model]);

  /** Walk Mode tap: open the marker under the finger, otherwise walk there. */
  const onMapPress = useCallback(
    (e: MapPressEvent) => {
      const p = percentToPx(e.xPercent, e.yPercent);
      const screenPerPx = e.canvasScreenWidth / model.width;
      const hit = (q: Point) => Math.hypot(q.x - p.x, q.y - p.y) * screenPerPx <= MARKER_HIT_PX;
      if (restaurantMode) {
        const restaurant = restaurantInsights.find(({ restaurant: r }) => {
          const at = percentToPx(r.xPercent, r.yPercent);
          return Math.hypot((at.x - p.x) * screenPerPx, (at.y - p.y) * screenPerPx - RESTAURANT_MARKER_LIFT) <= RESTAURANT_HIT_PX;
        });
        if (restaurant) return openRestaurant(restaurant.restaurant.id);
      }
      const pin = model.pins.find((m) => isPinVisible(m, ctl.filter, zoomedIn, ctl.openTaskPinIds, selectedPinId) && hit({ x: m.xPx, y: m.yPx }));
      if (pin) return onPressPin(pin);
      const drop = showDrops ? ctl.activeDrops.find((d) => hit(percentToPx(d.xPercent, d.yPercent))) : undefined;
      if (drop) return onPressDrop(drop);
      walkTo(p.x, p.y);
    },
    [percentToPx, model, ctl.filter, ctl.openTaskPinIds, ctl.activeDrops, zoomedIn, selectedPinId, showDrops, onPressPin, onPressDrop, walkTo, restaurantMode, restaurantInsights, openRestaurant],
  );

  /** Where the open sheet's spot is on the ground (pins float above their landmark on the tilted render). */
  const sheetTarget = useMemo(
    () =>
      sheetContent
        ? sheetContent.kind === 'pin'
          ? { x: sheetContent.pin.groundX, y: sheetContent.pin.groundY }
          : percentToPx(sheetContent.drop.xPercent, sheetContent.drop.yPercent)
        : null,
    [sheetContent, percentToPx],
  );
  const { getGpsPosition } = player;
  const getDistanceMeters = useCallback(() => {
    const at = getGpsPosition();
    return at && sheetTarget ? metersBetweenPx(at, sheetTarget) : null;
  }, [getGpsPosition, sheetTarget]);

  const onWalkHere = useCallback(() => {
    if (!sheetTarget) return;
    setSheet(null);
    walkTo(sheetTarget.x, sheetTarget.y);
  }, [sheetTarget, walkTo]);

  const hasLockedZone = model.pins.some((p) => p.tier === 'primary' && !ctl.unlockedPinIds.has(p.id));
  const { claimTask, completeTask, revealAll, resetFog } = ctl.actions;
  const onClaim = useCallback((id: string) => void claimTask(id), [claimTask]);
  const onComplete = useCallback((id: string) => void completeTask(id), [completeTask]);
  const closeSheet = useCallback(() => setSheet(null), []);
  // The sheet is a Modal, which would cover a screen the host pushes: close it, then open the task once it's gone.
  const openTask = useMemo(
    () =>
      onOpenTask &&
      ((task: FestivalTaskDto) => {
        setSheet(null);
        setTimeout(() => onOpenTask(task), SHEET_CLOSE_MS);
      }),
    [onOpenTask],
  );
  const leaveSheet = useCallback((go: () => void) => {
    setSheet(null);
    setTimeout(go, SHEET_CLOSE_MS);
  }, []);
  const { variant, setVariant } = ctl;
  const toggleVariant = useCallback(() => setVariant(variant === 'night' ? 'day' : 'night'), [variant, setVariant]);
  const toggleWalk = useCallback(() => setWalkMode((w) => !w), []);
  const toggleFilters = useCallback(() => setFiltersOpen((open) => !open), []);

  const onWalkToNextZone = useCallback(() => {
    const target = pickNextZone(model, getPosition(), ctl.unlockedPinIds, ctl.discoveredPinIds);
    if (!target) return;
    setDemoOpen(false);
    walkTo(target.groundX, target.groundY);
  }, [model, getPosition, ctl.unlockedPinIds, ctl.discoveredPinIds, walkTo]);

  const { setAnchored, setAnchorScale } = player;
  const onToggleAnchor = useCallback(
    (on: boolean) => {
      if (on) setWalkMode(false);
      void setAnchored(on);
    },
    [setAnchored],
  );
  const statusPill = useMemo(
    () =>
      player.anchored && player.gpsStatus === 'onsite'
        ? { label: `ANCHOR ${player.anchorScale}X`, color: VX.success }
        : player.gpsStatus === 'offsite'
          ? { label: 'OFF-SITE', color: VX.amber }
          : null,
    [player.anchored, player.gpsStatus, player.anchorScale],
  );
  const onReanchor = useCallback(() => void setAnchored(true), [setAnchored]);
  const getConciergeContext = useCallback(
    () =>
      buildConciergeContext({
        model,
        insights: restaurantInsights,
        drops: ctl.drops,
        tasks: ctl.tasks,
        player: getPosition(),
        discoveredPercent: ctl.discoveredPercent,
        xp: ctl.totalXp,
        host: hostContext,
        now: Date.now(),
      }),
    [model, restaurantInsights, ctl.drops, ctl.tasks, getPosition, ctl.discoveredPercent, ctl.totalXp, hostContext],
  );
  const silenceSellyClips = useCallback(() => selly.current?.silence(), []);
  const sellyLive = useSellyLive({ ai, getContext: getConciergeContext, onSpeak: silenceSellyClips });
  const [sellyOpen, setSellyOpen] = useState(false);
  const planOrigin = useCallback(() => homeTarget(), [homeTarget]);
  const sellyPlan = useSellyPlan(viewport, planOrigin);
  const { stopSpeaking } = sellyLive;
  const { present: presentPlan } = sellyPlan;
  const openSellyLive = useCallback(() => setSellyOpen(true), []);
  const closeSellyLive = useCallback(() => {
    setSellyOpen(false);
    stopSpeaking();
  }, [stopSpeaking]);
  const showSellyPlan = useCallback(
    (stops: ConciergeStop[]) => {
      setSellyOpen(false);
      presentPlan(stops);
    },
    [presentPlan],
  );
  const focusSellyStop = useCallback(
    (stops: ConciergeStop[], index: number) => {
      setSellyOpen(false);
      presentPlan(stops, index);
    },
    [presentPlan],
  );
  const { getDiagnostics, getHeading, gpsStatus, source: locationSource } = player;
  const liveMode = walkMode ? 'WALK' : locationSource === 'anchor' ? 'ANCHOR' : locationSource === 'gps' ? 'GPS' : `GPS ${gpsStatus.toUpperCase()}`;
  const getLiveStatus = useCallback(() => {
    const p = getPosition();
    return { mode: liveMode, x: p.x, y: p.y, ticks: getDiagnostics().ticks, heading: getHeading() };
  }, [liveMode, getPosition, getDiagnostics, getHeading]);
  const { spawnBottleneckDrop } = ctl.actions;
  const toggleDemo = useCallback(() => setDemoOpen((v) => !v), []);
  const closeDemo = useCallback(() => setDemoOpen(false), []);
  const onSpawnBottleneck = useCallback(() => {
    setDemoOpen(false);
    void spawnBottleneckDrop();
  }, [spawnBottleneckDrop]);
  const onUnlockAll = useCallback(() => {
    setDemoOpen(false);
    revealAll();
  }, [revealAll]);
  const demoStats = useMemo(
    () => ({
      discoveredPercent: ctl.discoveredPercent,
      unlocked: ctl.unlockedPinIds.size,
      totalPins: model.pins.length,
      activeDrops: ctl.activeDrops.length,
      totalXp: ctl.totalXp,
    }),
    [ctl.discoveredPercent, ctl.unlockedPinIds.size, model.pins.length, ctl.activeDrops.length, ctl.totalXp],
  );

  const extraDemoActions = useMemo<MapDemoActionGroup | undefined>(
    () =>
      demoActions && {
        title: demoActions.title,
        actions: demoActions.actions.map((action) => ({
          ...action,
          onPress: () => {
            setDemoOpen(false);
            action.onPress();
          },
        })),
      },
    [demoActions],
  );

  const onReplayBriefing = useCallback(() => {
    setDemoOpen(false);
    selly.current?.replayBriefing();
  }, []);
  const onTestReaction = useCallback((kind: SellyReaction) => {
    setDemoOpen(false);
    selly.current?.testReaction(kind);
  }, []);

  const onResetFog = useCallback(async () => {
    setSheet(null);
    selly.current?.resetIntro();
    await resetFog();
    teleport(start.x, start.y);
  }, [resetFog, teleport, start]);

  // static canvas layer (cached as one GPU texture on Android while a gesture runs): base map + fog
  const renderCanvas = (size: CanvasSize) => (
    <FogOfWarLayer
      width={size.width}
      height={size.height}
      imageWidth={model.width}
      imageHeight={model.height}
      circles={ctl.revealCircles}
      variant={variant}
      cleared={ctl.mapComplete}
    />
  );

  // live canvas layer: zone ripples scale with the map
  const renderLive = (size: CanvasSize) => (
    <>
      {ctl.ripples.map((r) => (
        <UnlockRipple key={r.id} ripple={r} canvasWidth={size.width} canvasHeight={size.height} imageWidth={model.width} onDone={ctl.removeRipple} />
      ))}
      {sellyPlan.plan ? <SellyRouteLine plan={sellyPlan.plan} size={size} imageWidth={model.width} imageHeight={model.height} /> : null}
    </>
  );

  // screen-space overlay at native scale (crisp at any zoom): pins + labels, packages, the player
  const renderOverlay = (camera: MapCamera, size: CanvasSize) => (
    <>
      <PinOverlay
        pins={model.pins}
        camera={camera}
        canvasWidth={size.width}
        canvasHeight={size.height}
        discoveredPinIds={ctl.discoveredPinIds}
        unlockedPinIds={ctl.unlockedPinIds}
        openTaskPinIds={ctl.openTaskPinIds}
        selectedPinId={selectedPinId}
        filter={ctl.filter}
        zoom={zoom}
        onPressPin={onPressPin}
      />
      {showDrops ? <SecretDropsLayer drops={ctl.activeDrops} camera={camera} selectedDropId={selectedDropId} onPressDrop={onPressDrop} /> : null}
      {restaurantMode ? (
        <RestaurantMarkersLayer
          insights={restaurantInsights}
          camera={camera}
          selectedId={restaurants.highlightedId}
          showNames={zoomedIn}
          onPress={openRestaurant}
        />
      ) : null}
      {stage.spotlight && stage.mainStage ? <SellySpotlight camera={camera} point={stage.mainStage} /> : null}
      {sellyPlan.plan ? <SellyRouteBeacons stops={sellyPlan.plan.stops} camera={camera} /> : null}
      <PlayerDot x={player.x} y={player.y} camera={camera} imageWidth={model.width} imageHeight={model.height} heading={player.heading} source={player.source} />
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
        insets={{ top: viewportTop, bottom: bottomClear }}
        homeTarget={homeTarget}
        onZoomEnd={onZoomEnd}
        onMapPress={walkMode && player.source === 'demo' ? onMapPress : undefined}
        onUserGesture={onUserGesture}
        controlsStyle={{ bottom: controlsBottom }}
        renderCanvas={renderCanvas}
        renderLive={renderLive}
        renderOverlay={renderOverlay}
      />

      <ValmaxHud
        topInset={insets.top}
        discoveredPercent={ctl.discoveredPercent}
        totalXp={ctl.totalXp}
        variant={variant}
        onToggleVariant={toggleVariant}
        filters={filters}
        filter={ctl.filter}
        onFilter={restaurants.selectFilter}
        filtersOpen={filtersOpen}
        onToggleFilters={toggleFilters}
        walkMode={walkMode}
        onToggleWalk={toggleWalk}
        locationSource={player.source}
        statusPill={statusPill}
        showDemo={showDemoControls}
        demoActive={demoOpen}
        onDemoPress={toggleDemo}
      />

      {banner ? <UnlockBanner key={banner.id} banner={banner} top={hudClear + 4} onDone={ctl.dismissBanner} /> : null}

      <SellyHost
        ref={selly}
        ready={ctl.ready}
        active={active}
        stage={stage}
        achievements={ctl.achievements}
        topClear={hudClear}
        controlsBottom={controlsBottom}
        onAsk={openSellyLive}
      />

      {sellyPlan.plan ? <SellyPlanPill count={sellyPlan.plan.stops.length} top={hudClear + 4} onPress={sellyPlan.refit} onClear={sellyPlan.clear} /> : null}

      <SellyLiveSheet
        visible={sellyOpen}
        live={sellyLive}
        bottomInset={insets.bottom}
        onClose={closeSellyLive}
        onShowPlan={showSellyPlan}
        onFocusStop={focusSellyStop}
      />

      {restaurantMode ? <RestaurantModePill count={restaurantCount} bottom={controlsBottom} onPress={restaurants.openList} /> : null}

      <RestaurantSheet
        view={restaurants.view}
        reviews={restaurants.reviews}
        ai={ai}
        bottomInset={insets.bottom}
        palette={sheetPalette}
        onClose={restaurants.close}
        onOpen={restaurants.openFromList}
        onBackToList={restaurants.backToList}
        onShowOnMap={restaurants.showOnMap}
      />

      <VenueBottomSheet
        content={sheetContent}
        bottomInset={insets.bottom}
        busyKey={ctl.busyKey}
        locationSource={player.source}
        getDistanceMeters={getDistanceMeters}
        onClose={closeSheet}
        onWalkHere={onWalkHere}
        onClaimTask={onClaim}
        onCompleteTask={onComplete}
        onOpenTask={openTask}
        leaveSheet={leaveSheet}
        renderPinQuests={renderPinQuests}
        palette={sheetPalette}
      />

      {showDemoControls ? (
        <DemoDrawer
          visible={demoOpen}
          top={hudClear + 4}
          bottomInset={bottomClear}
          busyKey={ctl.busyKey}
          walkMode={walkMode}
          onToggleWalkMode={setWalkMode}
          gpsStatus={player.gpsStatus}
          anchored={player.anchored}
          canAnchor={player.gpsStatus !== 'denied' && player.gpsStatus !== 'unavailable'}
          onToggleAnchor={onToggleAnchor}
          anchorScale={player.anchorScale}
          anchorScales={GPS.anchorScales}
          onAnchorScale={setAnchorScale}
          onReanchor={onReanchor}
          getGpsDiagnostics={player.getDiagnostics}
          getLiveStatus={getLiveStatus}
          canAutoWalk={player.source === 'demo' && hasLockedZone}
          onSpawnBottleneck={onSpawnBottleneck}
          onWalkToNextZone={onWalkToNextZone}
          onUnlockAll={onUnlockAll}
          onReplayBriefing={onReplayBriefing}
          onTestReaction={onTestReaction}
          variant={variant}
          variantMode={ctl.variantMode}
          onVariantMode={setVariant}
          onResetFog={onResetFog}
          extraActions={extraDemoActions}
          onClose={closeDemo}
          stats={demoStats}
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
