# Valmax Map (React Native)

This is a drop-in interactive festival map for the **Valmax** app (Nibiru 2026, Costinești). It has a Vice City neon HUD and a Bump-style fog of war that lifts as attendees walk around: the player's GPS position (or a simulated walk in demo) clears a trail through the fog, and walking up to a landmark unlocks its zone. No QR codes. It also includes quests per venue, Hidden Packages for spreading out crowds, an organizer demo drawer, and a Spring Boot API client with a built-in demo backend.

It works as soon as you add it to a project: `USE_MOCK_API = true` runs everything on an in-memory backend built from `assets/nibiru_pins.json`.

```
valmax-map-rn/
├── index.ts                      public exports
├── assets/                       nibiru_map_night.webp · nibiru_map_day.webp · nibiru_map_fog.webp · nibiru_pins.json
└── src/
    ├── ValmaxFestivalMap.tsx     <ValmaxFestivalMap /> (puts everything together)
    ├── components/
    │   ├── MapViewport.tsx       one canvas box locked to 2400:1500, pinch / wheel zoom 1x–6x, strictly clamped pan, + / − / recenter, Walk Mode taps
    │   ├── FogOfWarLayer.tsx     neon map <Image> + fog SVG <Mask> with soft <RadialGradient> reveals, same pixel box
    │   ├── PlayerDot.tsx         pulsing cyan/magenta player marker
    │   ├── UnlockRipple.tsx      neon shockwave when a zone unlocks / a package is collected
    │   ├── PinOverlay.tsx        markers that stay the same size on screen + rules that hide clutter
    │   ├── SecretDropsLayer.tsx  pulsing "?" radar pings drawn above the fog
    │   ├── VenueBottomSheet.tsx  venue / package sheet with quests, "Walk here (demo)" or the GPS distance
    │   ├── ValmaxHud.tsx         one slim bar: VALMAX, % DISCOVERED line, XP, Day/Night, Filters (chip row), WALK, DEMO
    │   ├── UnlockBanner.tsx      GTA-style toast ("ZONE UNLOCKED // PLANET PARK  +250 XP")
    │   ├── DemoDrawer.tsx        organizer crowd-control drawer
    │   └── NeonButton.tsx
    ├── hooks/
    │   ├── useValmaxMap.ts       state + actions (explore → automatic unlocks, tasks, drops, demo, banners, ripples)
    │   ├── useExploration.ts     walked trail + zone reveals → % DISCOVERED over the festival grounds
    │   └── usePlayerLocation.ts  expo-location GPS → map, simulated walking (taps, Walk here, arrows / WASD)
    ├── services/valmaxMapApi.ts  API_BASE_URL · USE_MOCK_API · HTTP client · demo fallback
    ├── services/mockMapBackend.ts in-memory backend (same rules as the real one)
    ├── data/                     pin model, festival fence polygon, quest seeds, Hidden Package spots
    ├── logic/                    % discovered, reveal + trail geometry, GPS mapper
    ├── config.ts                 zoom, radii, proximity, trail, GPS calibration, XP, entrance pin
    └── theme.ts                  palette, category colours, glyphs
```

## 1. Install

The module needs four native libraries.

**Expo (SDK 50+)**

```bash
npx expo install react-native-gesture-handler react-native-reanimated react-native-svg expo-location
```

For development builds, add the `expo-location` config plugin with a `locationWhenInUsePermission` text to `app.json` (Expo Go needs nothing).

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
| `initialVariant` | `'night'` | `'night'` or `'day'` artwork |
| `fit` | `'contain'` | `'contain'` shows the whole festival at 1x between the HUD and the bottom inset; `'cover'` fills that area |
| `showDemoControls` | `true` | DEMO pill + organizer drawer |
| `safeAreaInsets` | iOS 47/34, Android status bar | pass `useSafeAreaInsets()` if you use safe-area-context |
| `pinsFile` | bundled JSON | a newer `nibiru_pins.json` from the backend |
| `onPinPress`, `onDropPress` | – | analytics / navigation callbacks |

### Location and Walk Mode

- **On a phone at the festival** the map asks for location permission and follows the device GPS (`expo-location`). `config.ts → GEO_REFERENCE` turns a fix into map pixels: the scene behind `nibiru_pins.json` has +x east and +y north, every pin carries its scene position (`world`), and the scene → image transform is fitted on those. The origin, metres per scene unit and bearing are estimates: calibrate them on site.
- **Off-site, on web, or without permission** the player is simulated and starts at the entrance (Acces Rapid Nord). The drawer shows the GPS status.
- **WALK** (HUD) or the drawer's Walk Mode switch: tap or hold the map to walk the dot there, or use the arrow keys / WASD on web. Real GPS is ignored while it's on. Tapping a marker still opens it.
- Unlock proofs sent to the backend: `{ "method": "GEOFENCE", "location": {...} }` with real GPS, `{ "method": "DEMO" }` when simulated.

### Use the pieces directly

`index.ts` also exports `useValmaxMap`, `usePlayerLocation`, `useExploration`, `MapViewport`, `PlayerDot`, `FogOfWarLayer`, `PinOverlay`, `SecretDropsLayer`, `VenueBottomSheet`, `ValmaxHud`, `UnlockBanner`, `DemoDrawer`, the model (`DEFAULT_MAP_MODEL`, `buildMapModel`, `FESTIVAL_GROUNDS`, `createGeoMapper`), the images (`MAP_IMAGES`), the palette (`VALMAX_COLORS`) and every type.

## 3. How the map works

- **One canvas box.** The viewport computes a single whole-pixel box locked to `nibiru_pins.json` (2400 / 1500). The neon map, the fog SVG (`viewBox="0 0 2400 1500"`), ripples, pins, packages and the player dot all live in that one container (`overflow: hidden`), and only it is panned and zoomed, so layers can never drift apart. (On web an `<Image>` without an explicit size takes the asset's intrinsic 2400×1500, which used to spill past the fog.) Pan is clamped so every edge of the map can reach, but never leave, the edge of the visible area.
- **Pins are placed by percentage** of that canvas, so they land on the right pixel on any screen. Markers shrink by 1 ÷ zoom, so they stay the same size on screen while the map zooms underneath.
- **Unlock radii** (`config.ts`) are fractions of the map's short side (1500 px):

  | zone type | which pins | radius | unlocks within | XP |
  |---|---|---|---|---|
  | `DISTRICT` | `tier: "primary"` (Arena, Hype Play, Berăria, Promenade, Funfair, Central Stage…) | 0.20 → 300 px | 90 px | 250 |
  | `LOCAL` | `tier: "secondary"` | 0.09 → 135 px | 52 px | 75 |
  | `GATE` | `acces_*` entrances | 0.18 → 270 px | 90 px | 0 |

- **Walking clears fog.** Every player position adds a trail circle (105 px) once the player is 52 px away from earlier ones; spots already uncovered add nothing, so the SVG mask stays small. Walking within the proximity above unlocks a pin automatically: landmarks play the shockwave and the `ZONE UNLOCKED` toast, small spots just ripple. Walking up to a Hidden Package collects it.
- **% DISCOVERED** samples the map on a 120×75 grid and counts only the cells inside the festival fence (`data/grounds.ts`), so sea, roads and car parks never count and every cell can be reached on foot. A cell is discovered once it falls inside the inner 80 % of a revealed circle (trail, zone or package). From 96 % it snaps to 100 % and the fog fades out. Measured on the bundled data: a fresh session (only `acces_N`) is **3.5 %**, every landmark gives **87.5 %**, and walking the rest reaches 100 %. The trail is client-side (not sent to the backend).
- **Discovered vs. unlocked.** A pin is *discovered* when it sits inside any revealed area (you can see it). It is *unlocked* once you walked up to it; that grants the zone XP, reveals its full radius and makes its quests claimable.
- **Clutter rules.** With the `ALL` filter you see primary hubs and live drops, and secondary pins only once zoom ≥ 1.8. `QUESTS` shows pins with open quests. `DROPS` shows only packages. A category chip shows that whole category at any zoom.
- **Hidden Packages** render above the fog as pulsing `?` radar pings, so they pull people into fogged areas without revealing the building underneath. Collecting one clears fog in a 135 px radius around it. Package spots are tied to official pins in `data/dropSpots.ts`: Planet Park, Zone C, Funfair, Lidl / East strip, Big Top and Magazin Lidl.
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
  "multiplier": 2, "perk": "FREE DRINK",    // perk may be null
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
{ "reason": "BOTTLENECK", "sourcePinId": "A", "rewardXp": 400, "multiplier": 2, "perk": "FREE DRINK" }
```

- The server picks the spot: the most under-visited area that is still fogged, has no live package, and is as far as possible from `sourcePinId`.
- The demo backend does the same over `data/dropSpots.ts`. Suggested time to live is 20 min.
- Organizer-only: protect this endpoint with a role.

### `POST /api/drops/{dropId}/claim`, body `VerificationProofDto` → `200 ClaimDropResponseDto`

```json
{ "drop": { "id": "drop-zone-c-lx1k2-4", "status": "COLLECTED", "areaName": "ZONE C // BERĂRIA", "xPercent": 16.83, "yPercent": 37.46, "rewardXp": 400, "multiplier": 2, "perk": "FREE DRINK", "label": "HIDDEN PACKAGE", "reason": "BOTTLENECK", "nearPinId": "C", "spawnedAt": "…", "expiresAt": "…" }, "xpAwarded": 400, "totalXp": 800 }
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

1. Open the map. The whole festival fits on screen; only Acces Rapid Nord is revealed (**3.5 % DISCOVERED**) and the player dot stands at the entrance.
2. Tap **WALK**, then tap next to **Nibiru Arena**. The dot walks there, clearing a trail through the fog; zones it passes unlock on the way, and at the Arena a shockwave plays and the toast reads `ZONE UNLOCKED // NIBIRU ARENA +250 XP`.
3. Tap the Arena pin, claim a quest, then complete it (`TASK COMPLETE … +150 XP`).
4. Tap **DEMO**, then **SIMULATE CROWD BOTTLENECK AT ARENA → SPAWN SECRET DROP**. The map flies to a new pulsing **SECRET DROP** (2X XP + FREE DRINK) in a fogged area.
5. Tap the package, then **WALK HERE (DEMO)**. When the dot arrives, the toast reads `HIDDEN PACKAGE COLLECTED // … +400 XP` and the fog clears around it.
6. Use **AUTO-WALK TO NEXT ZONE** to reveal the festival hub by hub, **UNLOCK 100% MAP** to clear all fog at once, and **RESET FOG** to start over.

## 7. Verification

- `npm run typecheck` (TypeScript 5.3, `strict`, `noUnusedLocals`) passes against React Native 0.76, Reanimated 3.16, Gesture Handler 2.20 and react-native-svg 15.8 (`devDependencies`).
- The code uses Reanimated APIs that Reanimated 4 still exports (`runOnJS` is deprecated there but still available).
- The demo backend, the % discovered metric and the HTTP client (including the fallback to demo mode) were smoke-tested in Node against `nibiru_pins.json` and a fake Spring Boot server.
