# Valmax Map (React Native)

This is a drop-in interactive festival map for the **Valmax** app (Nibiru 2026, Costinești). It has a Vice City neon HUD and a Bump-style fog of war that lifts as attendees unlock zones. It also includes quests per venue, Hidden Packages for spreading out crowds, an organizer demo drawer, and a Spring Boot API client with a built-in demo backend.

It works as soon as you add it to a project: `USE_MOCK_API = true` runs everything on an in-memory backend built from `assets/nibiru_pins.json`.

```
valmax-map-rn/
├── index.ts                      public exports
├── assets/                       nibiru_map_night.webp · nibiru_map_day.webp · nibiru_map_fog.webp · nibiru_pins.json
└── src/
    ├── ValmaxFestivalMap.tsx     <ValmaxFestivalMap /> (puts everything together)
    ├── components/
    │   ├── MapViewport.tsx       pinch 1x–4x, clamped pan, double-tap, + / − / recenter, canvas locked to 2400:1500
    │   ├── FogOfWarLayer.tsx     fog + neon map, SVG <Mask> with soft <RadialGradient> reveals
    │   ├── UnlockRipple.tsx      neon shockwave when a zone unlocks / a package is collected
    │   ├── PinOverlay.tsx        markers that stay the same size on screen + rules that hide clutter
    │   ├── SecretDropsLayer.tsx  pulsing "?" radar pings drawn above the fog
    │   ├── VenueBottomSheet.tsx  venue / package sheet with quests and unlock actions
    │   ├── ValmaxHud.tsx         VALMAX pill, % DISCOVERED bar, XP, Day/Night, filter chips, DEMO pill
    │   ├── UnlockBanner.tsx      GTA-style toast ("ZONE UNLOCKED // PLANET PARK  +250 XP")
    │   ├── DemoDrawer.tsx        organizer crowd-control drawer
    │   └── NeonButton.tsx
    ├── hooks/useValmaxMap.ts     state + actions (unlock, tasks, drops, demo, banners, ripples)
    ├── services/valmaxMapApi.ts  API_BASE_URL · USE_MOCK_API · HTTP client · demo fallback
    ├── services/mockMapBackend.ts in-memory backend (same rules as the real one)
    ├── data/                     pin model, quest seeds, Hidden Package spots
    ├── logic/                    % discovered + reveal geometry
    ├── config.ts                 zoom, radii, XP, entrance pin
    └── theme.ts                  palette, category colours, glyphs
```

## 1. Install

The module only needs three native libraries.

**Expo (SDK 50+)**

```bash
npx expo install react-native-gesture-handler react-native-reanimated react-native-svg
```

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
| `verification` | none (unlocks succeed instantly, demo) | `{ scanQr, checkProximity }` hooks, see below |
| `initialVariant` | `'night'` | `'night'` or `'day'` artwork |
| `fit` | `'cover'` | `'cover'` fills the screen; `'contain'` shows the whole map at 1x |
| `layering` | `'sharp'` | see *Fog rendering* below |
| `showDemoControls` | `true` | DEMO pill + organizer drawer |
| `safeAreaInsets` | iOS 47/34, Android status bar | pass `useSafeAreaInsets()` if you use safe-area-context |
| `pinsFile` | bundled JSON | a newer `nibiru_pins.json` from the backend |
| `onPinPress`, `onDropPress` | – | analytics / navigation callbacks |

### QR / geofence hooks

```tsx
<ValmaxFestivalMap
  verification={{
    // open your scanner (expo-camera / vision-camera) → resolve the payload, or null if cancelled
    scanQr: async ({ kind, id, label }) => openQrScanner({ title: `Scan the ${label} code` }),
    // run your geofence (expo-location etc.) → resolve the location if inside, or null
    checkProximity: async ({ xPercent, yPercent }) => getLocationIfNear(xPercent, yPercent),
  }}
/>
```

When **Simulate Walk / Instant Unlock** is on in the demo drawer, both hooks are skipped and every action succeeds with `method: "DEMO"`. Instant Unlock starts on when the API is in mock mode.

### Use the pieces directly

`index.ts` also exports `useValmaxMap`, `MapViewport`, `FogOfWarLayer`, `PinOverlay`, `SecretDropsLayer`, `VenueBottomSheet`, `ValmaxHud`, `UnlockBanner`, `DemoDrawer`, the model (`DEFAULT_MAP_MODEL`, `buildMapModel`), the images (`MAP_IMAGES`), the palette (`VALMAX_COLORS`) and every type.

## 3. How the map works

- **Pins are placed by percentage.** The canvas has exactly the aspect ratio of `nibiru_pins.json` (`width / height` = 2400 / 1500). Every marker is placed at `xPercent` / `yPercent` of that canvas, so it lands on the right pixel on any screen. Markers shrink by 1 ÷ zoom, so they stay the same size on screen while the map zooms underneath.
- **Unlock radii** (`config.ts`) are fractions of the map's short side (1500 px):

  | zone type | which pins | radius | XP |
  |---|---|---|---|
  | `DISTRICT` | `tier: "primary"` (Arena, Hype Play, Berăria, Promenade, Funfair, Central Stage…) | 0.20 → 300 px | 250 |
  | `LOCAL` | `tier: "secondary"` | 0.09 → 135 px | 75 |
  | `GATE` | `acces_*` entrances | 0.18 → 270 px | 0 |

  Measured on the bundled data: a fresh session (only `acces_N`) is **6 %** discovered, one district adds about 10 %, and all primary hubs reach about 88 %.
- **% DISCOVERED** samples the map on a 120×75 grid. The total that can be discovered is every zone that could ever unlock (all pins plus all package spots). A cell counts as discovered once it falls inside the inner 80 % of a revealed circle.
- **Discovered vs. unlocked.** A pin is *discovered* when it sits inside any revealed area; its quests can then be claimed. It is *unlocked* when its own zone was checked into; that grants the zone XP and reveals its full radius.
- **Clutter rules.** With the `ALL` filter you see primary hubs and live drops, and secondary pins only once zoom ≥ 1.8. `QUESTS` shows pins with open quests. `DROPS` shows only packages. A category chip shows that whole category at any zoom.
- **Hidden Packages** render above the fog as pulsing `?` radar pings, so they pull people into fogged areas without revealing the building underneath. Collecting one clears fog in a 135 px radius around it. Package spots are tied to official pins in `data/dropSpots.ts`: Planet Park, Zone C, Funfair, Lidl / East strip, Big Top and Magazin Lidl.
- **Fog rendering** (`layering`):
  - `classic`: the fog image is the base, and the neon map is drawn on top through the SVG mask.
  - `sharp` (default): same picture, but the neon map is the native `<Image>` and the fog is the masked SVG layer (an inverted mask). A native image stays crisp when zoomed to 4x, while an SVG layer is rasterized at its 1x size, so only the fog loses sharpness.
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

// VerificationProofDto (request body for unlock / drop claim)
{ "method": "QR", "qrCode": "VALMAX-A-GATE" }                                     // QR
{ "method": "GEOFENCE", "location": { "latitude": 43.948, "longitude": 28.638, "accuracyMeters": 12 } }
{ "method": "DEMO" }                                                               // demo builds only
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
- Errors: `404` unknown pin, `400` invalid proof (QR missing or wrong, outside the geofence).

### `POST /api/tasks/{taskId}/claim` (no body) → `200 TaskActionResponseDto`

```json
{ "task": { "id": "t-A-1", "pinId": "A", "title": "…", "description": "…", "type": "CHECK_IN", "xp": 150, "status": "CLAIMED" }, "xpAwarded": 0, "totalXp": 250 }
```

- Allowed only when the task is `AVAILABLE` and its pin is discovered (unlocked, or inside a revealed area).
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
public record VerificationProofDto(String method, String qrCode, GeoPoint location) {}
public record UnlockResponseDto(String pinId, List<String> unlockedPinIds, int xpAwarded, int totalXp) {}
public record TaskActionResponseDto(FestivalTaskDto task, int xpAwarded, int totalXp) {}
public record SpawnDropRequestDto(String reason, String sourcePinId, Integer rewardXp, Integer multiplier, String perk) {}
public record ClaimDropResponseDto(SecretDropDto drop, int xpAwarded, int totalXp) {}
```

The quests in `src/data/questSeeds.ts` (77 tasks across the official venues and partners) are a ready-made seed for the backend database.

## 6. Pitch demo script

1. Open the map. Only Acces Rapid Nord is revealed (**6 % DISCOVERED**).
2. Tap the **Nibiru Arena** pin, then **UNLOCK ZONE (CHECK-IN / QR)**. A shockwave plays, the toast reads `ZONE UNLOCKED // NIBIRU ARENA +250 XP`, and the district lights up.
3. Claim a quest, then complete it (`TASK COMPLETE … +150 XP`).
4. Tap **DEMO**, then **SIMULATE CROWD BOTTLENECK AT ARENA → SPAWN SECRET DROP**. The map flies to a new pulsing **SECRET DROP** (2X XP + FREE DRINK) in a fogged area.
5. Tap the package, then **INSTANT COLLECT (DEMO)**. The toast reads `HIDDEN PACKAGE COLLECTED // … +400 XP` and the fog clears around it.
6. Use **WALK TO NEXT ZONE** to reveal the festival hub by hub, and **RESET FOG** to start over.

## 7. Verification

- `npm run typecheck` (TypeScript 5.3, `strict`, `noUnusedLocals`) passes against React Native 0.76, Reanimated 3.16, Gesture Handler 2.20 and react-native-svg 15.8 (`devDependencies`).
- The code uses Reanimated APIs that Reanimated 4 still exports (`runOnJS` is deprecated there but still available).
- The demo backend, the % discovered metric and the HTTP client (including the fallback to demo mode) were smoke-tested in Node against `nibiru_pins.json` and a fake Spring Boot server.
