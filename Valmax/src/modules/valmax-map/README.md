# Valmax Map (React Native)

This is a drop-in interactive festival map for the **Valmax** app (Nibiru 2026, Costinești). It has a Vice City neon HUD and a Bump-style fog of war that lifts as attendees walk around: the player's GPS position (or a simulated walk in demo) clears a trail through the fog, and walking up to a landmark unlocks its zone. No QR codes. It also includes quests per venue, Hidden Packages for spreading out crowds, an organizer demo drawer, and a Spring Boot API client with a built-in demo backend.

It works as soon as you add it to a project: `USE_MOCK_API = true` runs everything on an in-memory backend built from `assets/nibiru_pins.json`.

```
valmax-map-rn/
├── index.ts                      public exports
├── assets/                       nibiru_map_night.webp · nibiru_map_day.webp · nibiru_map_fog.webp · nibiru_pins.json
│   └── selly/                    briefing.mp3 · zone-unlock.mp3 · package-found.mp3 · selly-avatar.png (each optional)
└── src/
    ├── ValmaxFestivalMap.tsx     <ValmaxFestivalMap /> (puts everything together)
    ├── components/
    │   ├── MapViewport.tsx       one canvas box locked to 2400:1500, auto cover / contain fit, UI-thread pinch + pan, wheel zoom, clamped pan, + / − / recenter, Walk Mode taps
    │   ├── FogOfWarLayer.tsx     neon map <Image> + fog SVG <Mask> with soft <RadialGradient> reveals, same pixel box
    │   ├── PlayerDot.tsx         pulsing cyan/magenta player marker with a heading arrow and vision cone
    │   ├── UnlockRipple.tsx      neon shockwave when a zone unlocks / a package is collected
    │   ├── PinOverlay.tsx        markers that stay the same size on screen + rules that hide clutter
    │   ├── SecretDropsLayer.tsx  pulsing "?" radar pings drawn above the fog
    │   ├── VenueBottomSheet.tsx  venue / package sheet with quests, "Walk here (demo)" or the GPS distance
    │   ├── ValmaxHud.tsx         one slim bar: VALMAX, % DISCOVERED line, XP, Day/Night, Filters (chip row, open by default; ≡ hides / shows it), WALK, DEMO
    │   ├── UnlockBanner.tsx      GTA-style toast ("ZONE UNLOCKED // PLANET PARK  +250 XP")
    │   ├── DemoDrawer.tsx        organizer crowd-control drawer
    │   └── NeonButton.tsx
    ├── hooks/
    │   ├── useValmaxMap.ts       state + actions (explore → automatic unlocks, tasks, drops, demo, banners, ripples)
    │   ├── useExploration.ts     walked trail + zone reveals → % DISCOVERED over the festival fence (saved locally)
    │   ├── useFestivalLocation.ts live GPS (filtered + smoothed), off-site handling, "Anchor GPS here" (10x / 25x / 50x)
    │   └── useSimulatedWalk.ts   Walk Mode: tap / hold, "Walk here", arrows / WASD
    ├── selly/                    Selly, the voiced festival host: briefing card, co-pilot avatar, reactions, camera tour
    ├── services/valmaxMapApi.ts  API_BASE_URL · USE_MOCK_API · HTTP client · demo fallback
    ├── services/mockMapBackend.ts demo backend (same rules as the real one), state saved locally
    ├── services/progressStorage.ts AsyncStorage (localStorage on web) helpers
    ├── utils/gpsCalibration.ts   5 surveyed GCPs → GPS ↔ map (thin-plate spline), fence test, distances
    ├── data/                     pin model, exact festival fence polygon, quest seeds, Hidden Package spots
    ├── logic/                    % discovered, reveal + trail geometry
    ├── config.ts                 zoom, radii, proximity (m), trail, GPS filtering, XP, entrance pin
    └── theme.ts                  palette, category colours, glyphs
```

## 1. Install

The module needs six native libraries.

**Expo (SDK 50+)**

```bash
npx expo install react-native-gesture-handler react-native-reanimated react-native-svg expo-location @react-native-async-storage/async-storage expo-audio lucide-react-native
```

For development builds, add the `expo-location` config plugin with a `locationWhenInUsePermission` text to `app.json` (Expo Go needs nothing). Selly only plays audio, so configure the `expo-audio` plugin with `microphonePermission: false`, `recordAudioAndroid: false` and `enableBackgroundPlayback: false`.

On Expo SDK 54+ with Reanimated 4, Expo also installs `react-native-worklets`, so you don't need to do anything extra. Run `npx expo prebuild` (or use a development build) if you're not using Expo Go.

**Bare React Native CLI (0.74+)**

```bash
npm install react-native-gesture-handler react-native-reanimated react-native-svg
cd ios && pod install && cd ..
```

Then add the Reanimated Babel plugin **last** in `babel.config.js`:

```js
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: ['react-native-reanimated/plugin'], // Reanimated 4: 'react-native-worklets/plugin'
};
```

**Add the module to your app.** Copy the `valmax-map-rn/` folder into your project, for example `src/valmax-map-rn/`. You don't need its own `node_modules` or `package.json`; those exist only for type-checking it on its own. Metro bundles `.webp` and `.json` by default.

## 2. Usage (5 lines)

```tsx
import React from 'react';
import { ValmaxFestivalMap } from './src/valmax-map-rn';

export default function MapScreen() {
  return <ValmaxFestivalMap />;
}
```

`<ValmaxFestivalMap />` wraps itself in a `GestureHandlerRootView`, so it works inside any navigator screen.

### Props

| prop | default | |
|---|---|---|
| `api` | shared `valmaxMapApi` | your own `createValmaxMapApi({...})` client |
| `initialVariant` | `'auto'` | `'auto'` follows the device clock (day 07:00–19:59, night 20:00–06:59, re-checked every minute and on returning to the app); `'day'` or `'night'` starts pinned to that artwork. The HUD ☀/☾ button pins a theme for the session; DEMO drawer → Map theme → AUTO or Reset Fog returns to local time |
| `fit` | `'auto'` | `'auto'`: `'cover'` on portrait / narrow screens (full-bleed, the HUD floats over the map, opens centred on the player), `'contain'` on wide ones (the whole festival below the HUD). Max zoom is 3.5× the cover size either way |
| `showDemoControls` | `true` | DEMO pill + organizer drawer |
| `safeAreaInsets` | iOS 47/34, Android status bar | system insets: pass `useSafeAreaInsets()` if you use safe-area-context |
| `bottomOverlay` | `0` | floating UI over the bottom of the map above the safe area, e.g. a floating tab bar's height + gaps |
| `active` | `true` | whether the screen is focused: `false` stops Selly's voice and folds her card into the avatar |
| `pinsFile` | bundled JSON | a newer `nibiru_pins.json` from the backend |
| `onPinPress`, `onDropPress` | – | analytics / navigation callbacks |

### Location, GPS calibration and Walk Mode

**Calibration** (`src/utils/gpsCalibration.ts`): five surveyed ground control points tie GPS to the 2400×1500 render. Their pixels are on the render's ground plane (the orthographic camera, fitted on `nibiru_pins.json` world → px to 0.04 px, so marker heights don't skew them). A least-squares affine fit misses by up to 28.8 m, over the 18 m limit, so the mapper is a thin-plate spline through the GCPs, and map → GPS is its exact (Newton-refined) inverse:

| GCP | lat, lng | px | affine residual | TPS residual |
|---|---|---|---|---|
| North Entrance (railway side) | 43.9668347, 28.6411579 | 86.5, 593.3 | 25.7 m | 0.000 m |
| Lidl roof centre | 43.9643928, 28.6467993 | 1616.9, 193.0 | 25.3 m | 0.000 m |
| East Entrance (Str. Emil Costinescu) | 43.9617452, 28.6455836 | 1932.4, 710.3 | 28.8 m | 0.000 m |
| SW corner (railway, below Big Top) | 43.9638240, 28.6393488 | 684.7, 1247.1 | 20.3 m | 0.000 m |
| X-plaza roundabout | 43.9641851, 28.6435474 | 1161.6, 637.1 | 9.6 m | 0.000 m |

Exports: `gpsToMap(lat, lng)`, `mapToGps(xPercent, yPercent)`, `distanceMeters(...)` (haversine) and `isInsideFestivalBounds(xPercent, yPercent)` (ray casting against the exact fence from `nibiru_build.py`, so the sea and the streets are outside).

- **Live GPS** (`useFestivalLocation`): asks for foreground permission, then `watchPositionAsync` (BestForNavigation, every 1 s / 1 m). Readings worse than 35 m accuracy are dropped and the rest are smoothed (EMA); the dot glides to each fix in 350 ms on the UI thread. Inside the fence (or within 30 m of it, since the entrances sit on the fence line) GPS drives the player: the trail grows every 1.5 % of the map width (36 px ≈ 13 m) inside the fence, and pins unlock within their real-world proximity. Off-site, real GPS doesn't move the dot (you're not on the map): use Walk Mode or Anchor.
- **Off-site** (e.g. at a hackathon in Bucharest): an `OFF-SITE` pill shows in the HUD, the dot stays put, and Walk Mode keeps working. With no permission or no geolocation (e.g. desktop web, plain-http LAN) the player is simulated.
- **Anchor GPS here** (DEMO drawer): your current real position becomes the North Entrance, and one real metre counts 25 m on the map by default (presets 10x / 25x / 50x; switching keeps the dot where it is), so a short walk in a room crosses Nibiru with live GPS. The HUD shows `ANCHOR 25X`. **Re-anchor here** resets the origin to where you stand. While anchored, GPS uses the indoor `GPS_ANCHOR` profile (`config.ts`): fused High accuracy (BestForNavigation can stall waiting for satellites indoors on Android), every 0.5 s with no distance filter, readings up to 150 m accepted (only spikes dropped) with light smoothing (EMA 0.5), and the dot glides to each fix in 300 ms. While anchored the dot is always on the map (clamped to the image): walking off the fence no longer freezes it as OFF-SITE. Real festival GPS uses the `GPS_ONSITE` profile (BestForNavigation, 1 s / 1 m, ≤ 35 m, EMA). The drawer's diagnostics line (`GPS ANCHOR: 0.4s ago · ±18m · os 0.2s · dropped 0`) tells app delay from hardware delay: `ago` is time since the last accepted fix, `os` how old that fix already was when it reached the app.
- **Heading arrow** (`usePlayerHeading`, pure maths in `utils/headingMath.ts`): the arrow art points up at 0° and rotates clockwise around the dot's centre, so a movement vector maps to `atan2(dy, dx) + 90°`. In Walk / Demo mode only the walking direction counts (every 8 px), and the compass is off. With GPS or Anchor, movement needs 18 px, and its direction is smoothed on unit vectors. After 2 s standing still, the compass (`watchHeadingAsync`, true north when available) takes over: circular EMA on sin/cos (α 0.12), a 6° deadband, at most every 120 ms, converted by `bearingToMapAngle` through the calibration (north is up-left on this render). Switching between movement and compass blends over 600 ms. The rotation shared value is unwrapped along the shortest arc, so 359° → 0° is a 1° turn. Tuning is in `HEADING` (`config.ts`).
- **DEMO drawer live line:** mode (WALK / ANCHOR / GPS / GPS OFF-SITE…), the player's map `x y`, the GPS tick counter (every reading received) and the heading source and angle (`MOVE` / `COMPASS · 123°`), refreshed 4× a second.
- **WALK** (HUD) or the drawer's Walk Mode switch: tap or hold the map to walk the dot there, or use the arrow keys / WASD on web. In Walk Mode a pan only starts after 12 px (`WALK_PAN_MIN_DISTANCE`), so a real finger's tap jitter isn't taken as a drag. GPS is ignored while it's on. Tapping a marker still opens it.
- **Saved progress:** the walked trail (and Unlock 100 %) and the demo backend's state (unlocked zones, XP, quests, packages) are saved with AsyncStorage (localStorage on web), so they survive reloads. **Reset Fog** clears both.
- Unlock proofs sent to the backend: `{ "method": "GEOFENCE", "location": {...} }` with real on-site GPS, `{ "method": "DEMO" }` when simulated or anchored.

### Restaurants and the AI review summary

A standalone layer, separate from quests, packages, fog and landmarks.

- **FOOD** filter chip (filter key `RESTAURANTE`), right after DROPS. Every chip is plain text; only the selected one is filled cyan. Selecting it switches to Restaurant Mode:
  - `isPinVisible` hides every quest, landmark and category pin, and packages are hidden too.
  - Only `RestaurantMarkersLayer` is drawn: one marker per place, with a food icon and the live `★ 4.6` average, plus the name once zoomed in or selected. The markers are dark glass with a coral edge, readable on both day and night art.
  - Any other filter (ALL, QUESTS, DROPS, categories) never draws a restaurant.
- **Data:** `data/restaurants.ts` holds 8 places on real food-court stall spots (Food Corner 1–3 / 4–13, Nibiru Promenade), each with a category, a `€`–`€€€` price level, opening hours and signature dishes in lei. `data/restaurantReviews.ts` holds 5–6 Romanian seed reviews each.
- **Reviews:** `hooks/useRestaurantReviews.ts` merges the seed reviews with your own, saved in AsyncStorage under `valmax-map/restaurant-reviews/v1`; Reset Fog doesn't touch them. It recomputes each place's average, star distribution and summary, and holds the summary card in an "AI actualizează rezumatul..." state for 500 ms after a new review.
- **AI summary** (`utils/reviewSummaryAi.ts` + `utils/reviewLexicon.ts`): no LLM endpoint is reachable from the app (the admin panel's assistant needs an admin session). Instead, an aspect-based analyzer runs on the device:
  - It splits each review into clauses (on punctuation and `dar / însă / iar / și / but / and`).
  - It detects seven aspects in Romanian and English: food, price, portions, wait/queue (and whether it happens in the evening or morning), service, vibe and sold-out items.
  - Polarity comes from aspect-specific cues: exact words, `prefix*` stems and phrases, with negation (`nu`, `fără`, `deloc`, `nimic` …). A clause with no cue falls back to the star rating, at half weight.
  - It totals every review, keeps the aspects mentioned in at least 20 % of them, and writes 1–2 Romanian sentences ("X și Y, dar/însă Z", plus "Părerile despre … sunt împărțite.") and up to 4 chips (`✓`, `⚠`, `⏱`, `⚡`). No sentence is stored per restaurant.
- **UI:**
  - `RestaurantModePill` (bottom, "Toate restaurantele (8)") opens `RestaurantSheet`, a single Modal (themed by `sheetPalette`) with two views:
    - the list, sortable by Rating / Preț / Nr. recenzii; tap a row for details, or its pin to pan the map;
    - the details: AI summary card, rating bars, Vezi pe hartă, specialities, reviews, and a review form with a 1–5 star picker.
  - The sheet shrinks to fit above the Android keyboard, and the scroll view adjusts its insets on iOS.
  - `useRestaurantMode` holds the mode's state; `RESTAURANT_FILTER`, `RESTAURANTS_UI` (in `config.ts`) and the restaurant API are exported from `index.ts`.

### Real AI: Gemini summaries and Selly Live

The module takes an optional `ai: ValmaxMapAi` prop (`services/aiTypes.ts`): `summarizeRestaurant` and `askConcierge`. The host app wires it to the adminpanel proxy (`/api/valmax-ai/*`, Gemini). Everything works without it.

- **Restaurant summaries** (`hooks/useRemoteReviewSummary.ts`):
  - Each restaurant's reviews go to Gemini, cached in memory by `restaurantId:reviewCount:latestReviewHash`, so reopening is instant and a new review re-queries.
  - The card shows "Gemini AI analizează recenziile..." while it waits, then a `✨ Gemini AI` badge.
  - Any failure or timeout (8 s) falls back to the on-device analyzer, with the badge `⚡ AI Offline`. `utils/aiCircuit.ts` skips the network for 30 s after a failure, so a dead proxy never makes the user wait.
- **Selly Live** (`selly/SellyLiveSheet.tsx`, `useSellyLive.ts`): tapping Selly's avatar on the map opens a dark sheet with a LIVE AI badge, a voice toggle, three one-tap prompts and a text input.
  - **Grounding:** `buildConciergeContext` sends only real data: restaurants (rating, local summary, queue signal, walking minutes), active packages, open quests, upcoming sets mapped to pins (Mainstage → Nibiru Arena; The Fool; Berăria), position, XP and coins.
  - **Lineup:** the host's lineup is used when it starts within 12 h; otherwise `data/fallbackLineup.ts` builds sets relative to now.
  - **Answers:** each answer is spoken in Romanian (`expo-speech`, `ro-RO`; Selly's clips are silenced first) and shows numbered stop cards. `resolveStops` keeps only ids from the context, with their coordinates.
  - **Offline:** with no AI, `conciergeFallback.ts` picks the stops itself from the same context: best restaurant by rating and queue, nearest package or quest, and the set that fits the time budget.
- **Plan on the map** (`selly/SellyRoute.tsx`, `useSellyPlan.ts`): "Arată planul pe hartă" frames the stops with `MapViewport.fitTo`; tapping a stop card focuses on it. Numbered beacons and a dashed cyan route from the player show in every filter mode, with a "Planul lui Selly · N opriri · ✕" pill (tap it to re-frame).
- `ModalSheet` (`components/ModalSheet.tsx`) is the shared Modal bottom-sheet shell (restaurants, Selly Live).

### Selly, the festival host

`src/selly/` adds a voiced host on top of the map. The first time the map opens, her **briefing card** slides up above the tab bar and zoom buttons. It shows Romanian captions timed to `briefing.mp3`, an equalizer that moves only while you can hear her, mute / replay / ✕ controls, and three daily task pills (Nibiru Arena, 1 Hidden Package, 25 % of the map) that tick off live. Tapping a pill folds the card and flies the map to that goal. A flag in AsyncStorage (`valmax-map/selly-intro/v1`) stops the briefing from replaying on every visit, and Reset Fog clears it.

While the briefing plays, the camera pans to the nearest Hidden Package at 6.95 s and to Nibiru Arena (pin `A`, `MAIN_STAGE_PIN_ID`) with a pulsing ring at 9 s, then returns to the player. Any drag, pinch, wheel or zoom button press cancels the remaining moves (`onUserGesture` on `MapViewport`), and the audio keeps going. After the briefing, Selly sits as a round **co-pilot** avatar under the HUD (below the banner lane). Tapping it replays the briefing. Landmark unlocks and package collects (`ctl.achievements`, an event log read by nonce so events in the same tick aren't lost) play `zone-unlock.mp3` / `package-found.mp3`, tint her single 2 px border with the reaction colour (with a soft glow while she speaks) and show a 3-second speech bubble that never takes touches.

`sellyAssets.ts` loads exactly `selly-avatar.png`, `briefing.mp3`, `zone-unlock.mp3` and `package-found.mp3` from `assets/selly/` with `require.context`, so any of them may be missing. Names must match exactly; `selly-avatar.png.jpeg`, for example, is ignored. The avatar is shown cropped to a circle, so use a square head-and-shoulders photo. Without the avatar, a neon "S" shows instead. Without a clip, captions run on a timer. Dropping a file in picks it up with no code change. All Selly audio goes through one module-level channel in `useSellyVoice`, so two clips can never play together, even with two maps mounted. A new clip first stops the old player with `pause()`, `remove()` and `release()`; on native, `remove()` alone does not stop playback. Each clip holds a token, so late callbacks are ignored. Reactions never interrupt each other. While one plays, a different one waits in a one-slot queue and starts 250 ms after the first ends. A repeat of the same line is dropped, as is the same line within 2.5 s of the last. Replay, ✕, Mute and leaving the tab clear the queue. The voice plays with the iPhone silent switch on (`playsInSilentMode`) and, on web, shows "tap ▶" instead of trying blocked autoplay. Captions, tour cues and copy live in `sellyScript.ts`.

### Use the pieces directly

`index.ts` also exports `useValmaxMap`, `useFestivalLocation`, `useSimulatedWalk`, `usePlayerHeading`, `useExploration`, `MapViewport`, `PlayerDot`, `FogOfWarLayer`, `PinOverlay`, `SecretDropsLayer`, `VenueBottomSheet`, `ValmaxHud`, `UnlockBanner`, `DemoDrawer`, the model (`DEFAULT_MAP_MODEL`, `buildMapModel`, `FESTIVAL_GROUNDS`), the calibration (`gpsToMap`, `mapToGps`, `bearingToMapAngle`, `distanceMeters`, `isInsideFestivalBounds`, `GROUND_CONTROL_POINTS`, `CALIBRATION`), the images (`MAP_IMAGES`), the palette (`VALMAX_COLORS`) and every type.

## 3. How the map works

- **Smooth gestures.** Pan and pinch are explicit worklets on the UI thread that only write shared values (translate + scale of the canvas); `onUpdate` never calls into JS. The pinch zooms around the midpoint between the fingers, starts from the scale Android reports at activation (not 1), skips the frame where a finger lifts (its focal point jumps) and re-bases when the finger count changes, so nothing jumps. While it runs it owns the translation; the pan (one finger only, with its own baseline) re-bases afterwards. React only hears about the zoom when it settles (`onZoomEnd`). Pins, labels, packages and the player dot are not in the scaled canvas: they live in a screen-space overlay at native scale (sharp text and icons on Retina screens at any zoom), each placed on the UI thread from the camera's translate / scale (`components/mapCamera.ts`). The canvas holds a static layer (map, fog) and a live layer (ripples): on Android the static layer is cached as a GPU texture (`renderToHardwareTextureAndroid`) only while a gesture runs, so it composites at 60 fps but stays crisp when zoomed at rest, and the animated live layer never invalidates it.
- **Floating UI never traps the map.** The HUD (bar + status row) and the bottom bars (`bottomOverlay` + safe area) float over the map. The map fills the screen behind them (`#0A0814` around it), and the pan range lets every edge of the map reach the unobstructed area between them, at every zoom: drag the top-right corner (Central Stage B, Lidl) down below the HUD, or the bottom venues up above a tab bar.
- **Venue sheet.** It opens in a transparent `<Modal>` (above any tab bar, padded for the system navigation bar), closes with ✕, the backdrop, a downward drag or Android back, and unmounts once it has slid away, so nothing peeks while it's closed.
- **One canvas box.** The viewport computes a single whole-pixel box locked to `nibiru_pins.json` (2400 / 1500). The neon map, the fog SVG (`viewBox="0 0 2400 1500"`), ripples, pins, packages and the player dot all live in that one container (`overflow: hidden`), and only it is panned and zoomed, so layers can never drift apart. (On web an `<Image>` without an explicit size takes the asset's intrinsic 2400×1500, which used to spill past the fog.) Pan is clamped as described above: every edge of the map can reach, but never pass, the edge of the unobstructed area.
- **Pins are placed by percentage** of the canvas and projected to the screen through the camera, so they land on the right pixel on any screen and keep their size while the map zooms underneath.
- **Unlock radii** (`config.ts`) are fractions of the map's short side (1500 px):

  | zone type | which pins | radius | unlocks within | XP |
  |---|---|---|---|---|
  | `DISTRICT` | `tier: "primary"` (Arena, Hype Play, Berăria, Promenade, Funfair, Central Stage…) | 0.20 → 300 px | 30 m | 250 |
  | `LOCAL` | `tier: "secondary"` | ≤ 0.035 → 52 px (see below) | ≤ 12 m | 75 |
  | `GATE` | `acces_*` entrances | 0.18 → 270 px | 30 m | 0 |

  Distances are real-world metres (through the GPS calibration) to the pin's ground point: markers float above their landmark on the tilted render, so zones, proximity and "Walk here" use the point under them.

  Minor spots only uncover their own building (`logic/spotFootprints.ts`): a stall's reveal radius is 55 % of the distance to its nearest venue, between 26 px (the building is always fully revealed) and 52 px, and its unlock proximity 45 % of that distance in metres, between 6 m and 12 m. Large structures listed in `data/spotFootprints.ts` (Big Top, the station, the shipwreck, camping, the X-path park, the kart track, Magazin Lidl, the geodesic dome) use their measured footprint radius and unlock at its edge. Measured on the bundled data: unlocking any one spot reveals no other pin, and no stall's position triggers another stall.

- **Walking clears fog.** Inside the fence, the player drops a trail circle (105 px ≈ 40 m) every 1.5 % of the map width (36 px ≈ 13 m) away from earlier ones; spots already uncovered add nothing, so the SVG mask stays small. Walking within the proximity above unlocks a pin automatically: landmarks play the shockwave and the `ZONE UNLOCKED` toast, small spots just ripple. Walking up to a Hidden Package collects it.
- **% DISCOVERED** samples the map on a 120×75 grid and counts only the cells inside the festival fence (`data/grounds.ts`), so sea, roads and car parks never count and every cell can be reached on foot. A cell is discovered once it falls inside the inner 80 % of a revealed circle (trail, zone or package). From 96 % it snaps to 100 % and the fog fades out. Measured on the bundled data: a fresh session (only `acces_N`) is **3.1 %**, every landmark gives **89.7 %**, and walking the rest reaches 100 %. The trail is client-side (saved locally, not sent to the backend).
- **Discovered vs. unlocked.** A pin is *discovered* when it sits inside any revealed area (you can see it). It is *unlocked* once you walked up to it; that grants the zone XP, reveals its full radius and makes its quests claimable.
- **Clutter rules.** With the `ALL` filter you see primary hubs and live drops, and secondary pins only once zoom ≥ 1.8. `QUESTS` shows pins with open quests. `DROPS` shows only packages. A category chip shows that whole category at any zoom. Text labels are for primary landmarks only (minor spots stay icon-only; their name is in the sheet): placed in screen space, selected first, then unlocked zones, then the rest when zoomed in, skipping any that would overlap another label or landmark, with the font growing slightly with zoom.
- **Hidden Packages** render above the fog as compact pulsing `?` radar badges (no text banner), so they pull people into fogged areas without revealing the building underneath. Collecting one clears fog in a 135 px radius around it. Package spots are tied to official pins in `data/dropSpots.ts`: Planet Park, Zone C, Funfair, Lidl / East strip, Big Top and Magazin Lidl.
- **Fog rendering.** The neon map is a native `<Image>` (crisp when zoomed to 6x) and the fog is an SVG image above it with an inverted mask of soft radial holes. Only the fog loses sharpness when zoomed, since an SVG layer is rasterized at its 1x size.
- **`code` vs. `zone`.** The current `nibiru_pins.json` stores the legend letter in `code` (A–V, partner letters, `17`), and older exports used `zone`. The model exposes `pin.zone = zone ?? code`.

## 4. Backend config

`src/services/valmaxMapApi.ts`:

```ts
export const API_BASE_URL = 'http://10.0.2.2:8080'; // Android emulator → host; use your LAN IP on a phone
export const USE_MOCK_API = true;                   // Local Demo Mode (flip to false for Spring Boot)
export const FALLBACK_TO_MOCK_ON_NETWORK_ERROR = true;
```

To pass a JWT:

```ts
const api = createValmaxMapApi({ useMock: false, baseUrl: 'https://api.valmax.app', getAuthToken: () => auth.token });
<ValmaxFestivalMap api={api} />
```

If `FALLBACK_TO_MOCK_ON_NETWORK_ERROR` is on and a request fails at the network level (unreachable or timed out), the client switches to the demo backend for the rest of the session and logs a warning. HTTP errors (4xx/5xx) are passed through as `ValmaxApiError { status, message }`.

## 5. Spring Boot JSON contract

All endpoints use `application/json`. Send `Authorization: Bearer <jwt>` when `getAuthToken` returns a token. Error responses should be `{"message": "..."}` with the status codes below; the message is shown in the app's toast.

### Shared objects

```jsonc
// FestivalTaskDto
{ "id": "t-A-1", "pinId": "A", "title": "Check in at Nibiru Arena",
  "description": "Scan the Arena gate code to log your first main-stage visit.",
  "type": "CHECK_IN",            // CHECK_IN | PHOTO | TRY_STAND | WATCH_SET | PLAY | VISIT | SOCIAL
  "xp": 150,
  "status": "AVAILABLE" }        // AVAILABLE | CLAIMED | COMPLETED

// SecretDropDto
{ "id": "drop-zone-c-lx1k2-4", "label": "HIDDEN PACKAGE", "areaName": "ZONE C // BERĂRIA",
  "xPercent": 16.83, "yPercent": 37.46,     // same coordinate space as nibiru_pins.json
  "rewardXp": 400,                          // XP granted on claim (multiplier already applied)
  "multiplier": 2, "perk": null,    // perk may be a string; the Valmax app sends none
  "status": "ACTIVE",                       // ACTIVE | COLLECTED | EXPIRED
  "reason": "BOTTLENECK",                   // SEED | BOTTLENECK | ORGANIZER
  "nearPinId": "C",
  "spawnedAt": "2026-07-14T21:03:11.000Z", "expiresAt": "2026-07-14T21:23:11.000Z" }  // expiresAt may be null

// VerificationProofDto (request body for unlock / drop claim, sent automatically when the player gets close)
{ "method": "GEOFENCE", "location": { "latitude": 43.9605, "longitude": 28.6395, "accuracyMeters": 12 } }
{ "method": "DEMO" }                                                               // simulated walk (demo builds only)
```

### `GET /api/map/state` → `200 MapStateDto`

```json
{
  "userId": "u-123",
  "totalXp": 0,
  "unlockedPinIds": ["acces_N"],
  "tasks": [ { "id": "t-A-1", "pinId": "A", "title": "Check in at Nibiru Arena", "description": "…", "type": "CHECK_IN", "xp": 150, "status": "AVAILABLE" } ],
  "drops": [ { "id": "drop-planet-park-1", "label": "HIDDEN PACKAGE", "areaName": "PLANET PARK", "xPercent": 33.53, "yPercent": 58.51, "rewardXp": 300, "multiplier": 1, "perk": null, "status": "ACTIVE", "reason": "SEED", "nearPinId": "G", "spawnedAt": "2026-07-14T18:00:00Z", "expiresAt": null } ],
  "serverTime": "2026-07-14T21:00:00Z"
}
```

`pinId` values are the `id`s from `nibiru_pins.json` (`A`, `B`, `acces_N`, `food_promenade`, `P_M`, …). A new user starts with the entrance unlocked.

### `POST /api/map/unlock/{pinId}`, body `VerificationProofDto` → `200 UnlockResponseDto`

```json
{ "pinId": "A", "unlockedPinIds": ["acces_N", "A"], "xpAwarded": 250, "totalXp": 250 }
```

- Unlocking is idempotent: unlocking again returns `xpAwarded: 0`.
- XP: primary hub 250, secondary 75, entrance 0.
- Errors: `404` unknown pin, `400` invalid proof (outside the geofence).

### `POST /api/tasks/{taskId}/claim` (no body) → `200 TaskActionResponseDto`

```json
{ "task": { "id": "t-A-1", "pinId": "A", "title": "…", "description": "…", "type": "CHECK_IN", "xp": 150, "status": "CLAIMED" }, "xpAwarded": 0, "totalXp": 250 }
```

- Allowed only when the task is `AVAILABLE` and its pin is unlocked (the app only offers it then).
- Errors: `404` unknown task, `409` wrong status or zone still fogged.

### `POST /api/tasks/{taskId}/complete` (no body) → `200 TaskActionResponseDto`

```json
{ "task": { "id": "t-A-1", "status": "COMPLETED", "pinId": "A", "title": "…", "description": "…", "type": "CHECK_IN", "xp": 150 }, "xpAwarded": 150, "totalXp": 400 }
```

- Allowed only when the task is `CLAIMED`. Grants `task.xp`.
- Errors: `404`, `409`.

### `POST /api/drops/spawn`, body `SpawnDropRequestDto` → `200 SecretDropDto`

```json
{ "reason": "BOTTLENECK", "sourcePinId": "A", "rewardXp": 200, "multiplier": 2 }
```

- The server picks the spot: the most under-visited area that is still fogged, has no live package, and is as far as possible from `sourcePinId`.
- The demo backend does the same over `data/dropSpots.ts`. Suggested time to live is 20 min.
- Organizer-only: protect this endpoint with a role.

### `POST /api/drops/{dropId}/claim`, body `VerificationProofDto` → `200 ClaimDropResponseDto`

```json
{ "drop": { "id": "drop-zone-c-lx1k2-4", "status": "COLLECTED", "areaName": "ZONE C // BERĂRIA", "xPercent": 16.83, "yPercent": 37.46, "rewardXp": 200, "multiplier": 2, "perk": null, "label": "HIDDEN PACKAGE", "reason": "BOTTLENECK", "nearPinId": "C", "spawnedAt": "…", "expiresAt": "…" }, "xpAwarded": 400, "totalXp": 800 }
```

- Allowed only while the drop is `ACTIVE`. Grants `rewardXp`. Collected packages clear fog around them on the client.
- Errors: `404`, `409` already collected or expired, `400` invalid proof.

### `POST /api/map/reset` (optional, demo / organizer) → `200 MapStateDto`

Used by **Reset Fog** in the demo drawer.

### Java records (matching the JSON)

```java
public record FestivalTaskDto(String id, String pinId, String title, String description, String type, int xp, String status) {}
public record SecretDropDto(String id, String label, String areaName, double xPercent, double yPercent, int rewardXp,
                            int multiplier, String perk, String status, String reason, String nearPinId,
                            Instant spawnedAt, Instant expiresAt) {}
public record MapStateDto(String userId, int totalXp, List<String> unlockedPinIds, List<FestivalTaskDto> tasks,
                          List<SecretDropDto> drops, Instant serverTime) {}
public record GeoPoint(double latitude, double longitude, Double accuracyMeters) {}
public record VerificationProofDto(String method, GeoPoint location) {}
public record UnlockResponseDto(String pinId, List<String> unlockedPinIds, int xpAwarded, int totalXp) {}
public record TaskActionResponseDto(FestivalTaskDto task, int xpAwarded, int totalXp) {}
public record SpawnDropRequestDto(String reason, String sourcePinId, Integer rewardXp, Integer multiplier, String perk) {}
public record ClaimDropResponseDto(SecretDropDto drop, int xpAwarded, int totalXp) {}
```

The quests in `src/data/questSeeds.ts` (77 tasks across the official venues and partners) are a ready-made seed for the backend database.

## 6. Pitch demo script

1. Open the map. The whole festival fits on screen; only Acces Rapid Nord is revealed (**3.1 % DISCOVERED**) and the player dot stands at the entrance. Selly's briefing plays (replay it anytime from **DEMO → REPLAY SELLY BRIEFING**; **TEST UNLOCK VOICE** / **TEST PACKAGE VOICE** fire her reactions).
2. Tap **WALK**, then tap next to **Nibiru Arena**. The dot walks there, clearing a trail through the fog; zones it passes unlock on the way, and at the Arena a shockwave plays and the toast reads `ZONE UNLOCKED // NIBIRU ARENA +250 XP`.
3. Tap the Arena pin, claim a quest, then complete it (`TASK COMPLETE … +150 XP`).
4. Tap **DEMO**, then **SIMULATE CROWD BOTTLENECK AT ARENA → SPAWN SECRET DROP**. The map flies to a new pulsing **SECRET DROP** (200 XP × 2) in a fogged area.
5. Tap the package, then **WALK HERE (DEMO)**. When the dot arrives, the toast reads `HIDDEN PACKAGE COLLECTED // … +400 XP` and the fog clears around it.
6. Use **AUTO-WALK TO NEXT ZONE** to reveal the festival hub by hub, **UNLOCK 100% MAP** to clear all fog at once, and **RESET FOG** to start over.

## 7. Verification

- `npm run typecheck` (TypeScript 5.3, `strict`, `noUnusedLocals`) passes against React Native 0.76, Reanimated 3.16, Gesture Handler 2.20 and react-native-svg 15.8 (`devDependencies`).
- The code uses Reanimated APIs that Reanimated 4 still exports (`runOnJS` is deprecated there but still available).
- The demo backend, the % discovered metric and the HTTP client (including the fallback to demo mode) were smoke-tested in Node against `nibiru_pins.json` and a fake Spring Boot server.

## 8. Local changes for the Valmax app

- **`onOpenTask?: (task) => void`** on `<ValmaxFestivalMap>`, plus an optional **`actionLabel`** on `FestivalTaskDto`. When both are set, a task's card shows one button with that label in place of Claim / Complete; it closes the venue sheet (a `Modal`), then calls `onOpenTask` about 300 ms later so the host can push its own screen. "Walk here to unlock" still comes first.
- **`refreshSignal?: number`**: change it to reload the map state from the API (the first value is ignored; the map loads on mount).
- **`focusPin?: { pinId, key } | null`**: glide to that pin (zoom 2.4) and open its sheet, once per `key` and only while `active`. Pass a new `key` to focus the same pin again.
- The Valmax app passes its own `api` (`FestivalMapApi`): unlocks, pin XP and shared hidden packages from Spring, and the app's real tasks on pins.
- **Packages:** no perks (the crowd-control package's "FREE DRINK" is gone), and collecting pays `rewardXp × multiplier`: crowd-control is 200 × 2 = 400, also in the demo backend (`DROP_REWARDS`).
