---
paths:
  - "Valmax/**"
---

# Valmax (Expo app) rules

Also read `Valmax/AGENTS.md` for Expo specifics. Expo changes every SDK: check the version in `Valmax/package.json` (currently SDK 58) and the versioned docs at `https://docs.expo.dev/versions/v58.0.0/` before using an Expo or React Native API you are not sure about. Don't rely on memory for those APIs.

## Verification: keep it fast

- **Do not run ESLint** (`npx expo lint`) as part of normal work. Run it only when asked or right before a release/demo build.
- Run `npx tsc --noEmit` (from `Valmax/`) only after changes that could break types: new or changed props, shared types, API types, or refactors that span files. Skip it for styling or copy changes.
- Don't start the dev server yourself unless asked; the developer runs `npx expo start`.
- Install packages with `npx expo install <pkg>`, never `npm install <pkg>`, so versions match the SDK.

## Structure

```
src/
  app/          Routes only (Expo Router): a map of URLs, no UI code. See "Screens and navigation".
  pages/        One folder per screen: pages/<name>/<Name>Page.tsx, plus pages/<name>/components/
                for pieces only that screen uses.
  components/   App-wide building blocks (AppTabs, ThemedText, ThemedView, AppearancePicker).
  ui-components/ Design-system components (ElevatedButton, IconButton, ScreenHeader). One folder
                per component: <name>/{Component.tsx, styles.ts, index.ts}; re-export it from
                ui-components/index.ts and import from `@/ui-components`.
  navigation/   Navigation config: routes.ts (typed URLs), tabs.ts (the tab list).
  hooks/        Shared hooks (use-*.ts).
  services/api/ Backend client (axios): config.ts, client.ts, api-error.ts, api.types.ts,
                and one <resource>.api.ts per backend resource.
  store/        Redux Toolkit + redux-persist (AsyncStorage). One folder per slice:
                store/<name>/<name>.slice.ts (+ <name>.thunks.ts for async work).
  theme/        Semantic color tokens (colors.ts). Read via useColors().
  constants/    Fonts, spacing, layout constants (no colors).
  utils/        Pure helper functions, no React.
  modules/      Self-contained feature packages dropped in whole, with their own internals
                (valmax-map/). Import only from the module's index: `@/modules/valmax-map`.
```

- Pages compose components and call hooks. Shared logic goes in `hooks/`, state in `store/`, backend calls in `services/api/`.
- Import with the `@/` alias (`@/components/...`), never long `../../` paths.
- Platform-specific variants use suffixes: `Foo.tsx`, `Foo.web.tsx`, `Foo.ios.tsx`.

## Screens and navigation

```
app/
  _layout.tsx          Providers + root <Stack> (headerShown: false)
  (tabs)/_layout.tsx   <AppTabs />: screens in (tabs)/ show the tab bar
  (tabs)/index.tsx     /          -> HomePage: header (avatar, greeting, coins → Shop, Scan), level-ring hero,
                                    BeNibiru row (my status + friends' Instants), Explore Nibiru map card, festival line-up (Save set; "My saved" → /my-lineup), squad card (→ Profile),
                                    rewards row (Daily spin → wheel, My prizes)
  (tabs)/map.tsx       /map       -> MapPage (festival map)
  (tabs)/quests.tsx    /quests    -> QuestsPage: the player's quest log, see "Quests" below
  (tabs)/shop.tsx      /shop      -> ShopPage: coins, category chips, sponsor offer, 2-column grid, buy sheet, voucher QR
  (tabs)/profile.tsx   /profile   -> ProfilePage
  friends/index.tsx       /friends             -> FriendsPage, pushed over the tabs (Profile → My friends; not a tab)
  friends/search.tsx      /friends/search      -> FriendSearchPage, pushed over the tabs
  settings/index.tsx      /settings            -> SettingsPage, pushed over the tabs (no tab bar)
  settings/developer/index.tsx   /settings/developer         -> DeveloperPage, __DEV__ only (Stack.Protected)
  settings/developer/colors.tsx  /settings/developer/colors  -> ColorsPage (token preview), __DEV__ only
  settings/developer/task-codes.tsx  /settings/developer/task-codes  -> TaskCodesPage (org's task QRs), __DEV__ only
  settings/developer/map.tsx     /settings/developer/map     -> MapPage pushed (back button), __DEV__ only
  (modals)/spin-wheel.tsx        /spin-wheel                 -> SpinWheelPage, slide-up modal (round wheel button, top right of Home)
  (modals)/prizes/index.tsx      /prizes                     -> PrizesPage: won prizes, status Active/Used/Expired (gift button next to it)
  (modals)/prizes/[id].tsx       /prizes/:id                 -> VoucherPage: QR of the voucher code, stand, expiry; polls until it's used
  benibiru/capture.tsx           /benibiru/capture           -> BeNibiruCaptureModal (fullScreenModal): back + front photo, auto-publish, share for rewards
  benibiru/instant/[id].tsx      /benibiru/instant/:id       -> BeNibiruInstantViewer (fullScreenModal): a friend's view-once Instant
  users/[userId].tsx             /users/:id                  -> UserProfilePage: a player's profile (read-only ProfileHeader, GET /api/users/profile/{id})
  my-lineup.tsx                  /my-lineup                  -> MyLineupPage (pages/home/my-lineup): my saved sets as Home's LineupCards; a heart removes one
  tasks/hearing/[taskId].tsx     /tasks/hearing/:id          -> HearingTaskPage: the hearing check (swipe-back off)
  settings/developer/hearing.tsx /settings/developer/hearing -> DevHearingPage: the hearing check without time limits, __DEV__ only
```

- The `settings/developer/*` screens sit outside the signed-in guard (only `__DEV__` guards them), so in dev builds they open signed out too: Login shows a "Developer menu" link. Use this to test features without logging in or running Spring. Its "Open main app (demo tabs)" row signs in a demo session (`startDemoSession`: no tokens, no profile, like offline) and opens the tab shell; with a Spring backend running, its first 401 signs you out, so log in normally there.
- `GestureHandlerRootView` wraps the whole app in `app/_layout.tsx`. Reanimated needs no Babel config: `babel-preset-expo` adds the worklets plugin by itself.

- Route files are thin, about 5 lines: `export default function XRoute() { return <XPage /> }`. They only turn URL params (always strings) into typed props, e.g. `<TaskPage taskId={Number(taskId)} />`. The UI lives in `pages/`.
- **New screen:** create `pages/<name>/<Name>Page.tsx` and a route file. Put it in `app/(tabs)/` if it should show the tab bar, or directly in `app/` to push over the tabs with a back button. Register a root-level screen as `<Stack.Screen name="..." />` in `app/_layout.tsx`.
- **New tab:** add the route in `app/(tabs)/` and one entry in `src/navigation/tabs.ts` (name, href, title, Lucide icon). The tab bar (`AppTabs.tsx` with `components/tab-bar/FloatingTabBar`, the same on iOS, Android and web) reads that list; never hardcode tabs in it.
- The phone tab bar uses JS tabs (`expo-router/js-tabs`), not `native-tabs`: on iOS 26+ the system draws native tab bars as Liquid Glass and ignores custom colors, while ours is `surface.background`. Screens sit above the bar, so they need no extra bottom padding for it.
- **Modals:** add an `app/(modals)/` group with a Stack layout, registered in the root stack with `options={{ presentation: 'modal' }}`.
- **Auth (later):** wrap groups in `<Stack.Protected guard={...}>` in the root layout, e.g. `(auth)` when logged out and `(tabs)` when logged in.
- Confirmations ("are you sure?") use `ConfirmDialog` from `@/ui-components` (a themed modal with Cancel + confirm, `destructive` for red), not `Alert.alert`, which has no buttons on web.
- Headers: navigation headers are off. Every page starts with `<ScreenHeader title="..." />` from `@/ui-components` (`eyebrow` for the small uppercase line above the title, `subtitle`, `showBack` on pushed screens, `right` for `IconButton` actions). It handles the notch and status-bar inset. Exceptions: Home (its own `HomeHeader`) and Map (full-bleed, no header).
- Navigate with `useRouter()` from `expo-router` and the URLs in `src/navigation/routes.ts`: `router.push(ROUTES.settings)`, `router.back()`. Don't write URL strings inline. Typed routes are on, but they mistype index screens (`/settings/index` instead of `/settings`), so `ROUTES` is the one place that types URLs. Add an entry for every new screen.
- Sub-pages of a screen live inside its page folder and may use its components. Once a component is needed by unrelated pages, move it to `ui-components/` (as `SettingRow` / `SettingsSection` were, once Profile needed them).
- Dev-only UI: gate it with `__DEV__` in the page **and** wrap its route in `<Stack.Protected guard={__DEV__}>` so a production build can't reach it even by deep link.
- Icons: `lucide-react-native` (`<Settings color={color} size={24} />`) everywhere, tab bar included.

## Code style

- Folders are `kebab-case` (`pages/profile/`, `ui-components/icon-button/`). Component files are `PascalCase` and match the component (`ProfilePage.tsx`, `ScreenHeader.tsx`). Other files are `kebab-case` or camelCase like their main export: hooks `use-colors.ts`, `useElevatedButtonPress.ts`, slices `settings.slice.ts`, API `health.api.ts`, `styles.ts`, `index.ts`.
- Components are named exports (`export function ProfilePage`). Only route and layout files in `app/` use `export default`, because Expo Router requires it.
- TypeScript is strict. No `any`; use `unknown` and narrow it. Export the types other files need.
- Function components only. Props type sits next to the component (`type UserCardProps = {...}`).
- Styling: `StyleSheet.create` at the bottom of the file. Never hardcode hex values in components.
- One component per file, except tiny private helpers. Split a file once it passes ~200 lines or does two things.
- Keep state local first. Move it to a Redux slice in `src/store/` when several screens share it or it must survive an app restart.
- Handle loading, empty and error states for anything that fetches data.
- Screen data that should refresh when you come back to it: `useLoadOnFocus(load)` (`@/hooks/use-load-on-focus`), not `useFocusEffect` alone. It loads on mount and on every refocus, once even when both fire. Pass `{ onMount: false }` when the content already loads itself on mount and only needs a refresh on return (Friends' lists, Profile's squad section). Home, Shop, Prizes, Friends and the squad section use it. A focus-only loader on the first screen (Home after launch or login) never runs, because that initial focus event doesn't arrive.

## Theme and colors

- Colors come from semantic tokens in `src/theme/colors.ts` (`SemanticColors`, light + dark). Read them with `const colors = useColors()` and use them by role: `colors.text.primary`, `colors.surface.background`, `colors.cta.primary`, `colors.accent.solid`, `colors.negative.text`, and so on.
- To restyle the app, change the values in `theme/colors.ts`. A new token goes in the `SemanticColors` interface and in both `lightColors` and `darkColors`.
- Light or dark mode comes from `useColorScheme()` in `@/hooks/use-color-scheme`. It follows the user's choice (the persisted `settings.appearance`: system, light or dark), with `system` resolved to the phone's mode. Never import `useColorScheme` from `react-native`, because it ignores the user's choice.
- `AppearancePicker` (`@/components/AppearancePicker`) is the light/dark/system switch, used on the Settings screen.
- To try new colors, use Settings → Developer menu → Colors: tap a token, type a hex or pick a preset, and the page re-renders with it. The changes are listed as `group.token: '#HEX'` lines to copy into `theme/colors.ts`. This works through `ColorsOverrideProvider` (`src/theme/`), which makes `useColors()` return an overridden palette inside it. Only that page uses it.
- `ThemedText` (`themeColor`: a `text` token, e.g. `"secondary"`) and `ThemedView` (`type`: a `surface` token, e.g. `"top"`) read the same tokens. `src/constants/theme.ts` holds only fonts, spacing and layout constants, no colors.

## Design system

- Look: a premium music/event app, not a gaming UI. Light mode is the reference (#F7F6FC background, white cards, #EAE8F1 hairlines); dark mode is neutral graphite (#101116 / #191B23 / #22252F), not purple. Purple (`accent`) and pink (`streak`) are accents only: selected tab, primary CTA, XP progress, special rewards, small status dots. Coins keep their warm tone (`caution`).
- Surfaces are solid. The one brand gradient (`colors.brand.gradientStart → gradientEnd`) is allowed only on primary buttons, XP progress (bar, level ring), the voucher ticket and the logo mark; plus the dark fade on the map card's image. No page glows, no gradient cards, no neon borders; shadows only from `Elevation` (kept faint).
- Layout constants in `constants/theme.ts`: `ScreenPadding` (20, the side margin of every screen), `Radius` (sm 12, md 18, lg 24 for cards, xl 32 for sheets, pill), `Type` (display, title, heading, subheading, body, caption, label = small uppercase eyebrow, button), `Elevation`, `IconSize`.
- Artwork (map card, line-up art) stays dark in both modes: use `colors.festival` (`night`, `glass`, `veil`, `cyan`, `neon`, `onArt`, `onArtMuted`) on it, never `text.*`/`surface.*`, which flip with the mode. `colors.brand.glass` is only the floating tab bar.
- Building blocks in `@/ui-components` (reuse them before styling by hand): `Card` (default / sunken), `SectionHeader` (eyebrow, title, action), `PressableScale` (spring press + optional haptic; `outerStyle={{ flex: 1 }}` to fill a row), `GradientFill` (for the allowed cases above), `StatusBadge`, `CoinBalance`, `XpBar`, `LevelBadge`, `EmptyState`, plus `ElevatedButton`, `TextField`, `SearchBar`, `BottomSheet`, `ConfirmDialog`, `IconButton`, `SettingsSection` + `SettingRow` (titled card of icon rows with a chevron: Settings, Developer menu, Profile's Leaderboard and Games), and `SegmentedControl` (equal-width tabs in a sunken track: the leaderboard's Daily / Festival, `AppearancePicker`). `ScreenHeader` puts `right` actions on the title row (next to Back on pushed screens), so they never float alone.
- Motion: Reanimated, short springs, staggered `FadeInDown` on Home; every animation respects `useReducedMotion()`. On web, entering animations are skipped (they freeze half-way there). An absolute `Svg` needs `width="100%" height="100%"` or web draws it 300×150.

## Calling the backend

- All requests go through the helpers in `src/services/api/client.ts` (`getRequest`, `postRequest`, ...). The base URL comes from `config.ts` (`EXPO_PUBLIC_API_URL` + `/api`). Never call `fetch` or axios directly from components.
- One `<resource>.api.ts` per backend resource exporting typed functions (`getUser(id): Promise<UserApiResponse>`). Paths are relative to `/api` (`/users/${id}`).
- Request/response types go in `api.types.ts` and mirror the backend DTO records exactly.
- In dev builds every request prints one line in the `npx expo start` terminal, e.g. `[REQUEST/ GET]: /users/me Status: 200 (84 ms)` (`services/api/request-logger.ts`). Release builds log nothing.
- Every failure rejects with `ApiError`. Show users `apiErrorMessage(error, fallback)`. Check `error.isNetworkError` for offline, `error.code` for the backend's error code (`not_found`, `validation_failed`, ...), and `error.fieldErrors` for per-input form messages.

## App state and persistence

- Global state is Redux Toolkit in `src/store/`. In components, read with `useAppSelector(selectX)` and write with `useAppDispatch()(action(...))`, both from `@/store`. Never use plain `useSelector` or `useDispatch`.
- Persisted with `redux-persist` on AsyncStorage. To persist a slice, add its key to `whitelist` in `src/store/index.ts`. If you change a persisted slice's shape incompatibly, bump `version` or add a migration.
- Only pure-JS libraries or modules included in Expo Go (no native build). Don't add MMKV or other native storage.
- AsyncStorage is not encrypted: no tokens or passwords in Redux or `storage`. Use `expo-secure-store` for secrets.
- For one-off values the UI doesn't read through Redux, use `storage.get/set/remove` from `@/store/storage`.

## Auth

- Tokens live only in `src/services/auth/token-storage` (Keychain/Keystore via `expo-secure-store`; AsyncStorage on web through `token-storage.web.ts`). Never put them in Redux or other storage.
- The API client (`services/api/client.ts`) attaches `Authorization: Bearer <access token>` to every request except `/auth/*`. On a 401 it refreshes once and retries; parallel 401s share one refresh because the backend rotates refresh tokens. If refreshing fails, it wipes the tokens and calls the session-expired listener, which signs out. Pages never handle tokens.
- `store/auth`: `status` is `unknown` → `signedIn` / `signedOut`, plus `user` (the `/users/me` profile, `null` when offline). Thunks: `restoreSession` (run on launch by `useAppBootstrap`), `logIn`, `signUp`, `logOut`, `sessionExpired`. Read with `selectIsSignedIn` and `selectCurrentUser`.
- Routing: `app/_layout.tsx` renders nothing while `unknown`, then `<Stack.Protected guard={!isSignedIn}>` shows `(auth)/` (Login) and `guard={isSignedIn}` shows everything else except the dev screens (`__DEV__` only, signed in or out). Logging in or out only dispatches; the guard switch navigates. Signed-out screens live in `app/(auth)/` (`/login`, `/register`) and are built with `pages/auth/components/AuthFormLayout`. Map request errors with `toAuthFormErrors` (`pages/auth/auth-errors.ts`): `validation_failed` messages go under their fields, and specific codes too (e.g. `email_taken` → email).
- Dev logins (all `password123`, see `DevDataSeeder`): players `alex.rivera@example.com` (squad leader, has XP), `maya.chen@example.com`, … (10 in all); `admin@example.com`, `staff@example.com` (redeems vouchers); organization staff `andrei.ionescu@valmaxfestival.com` / `ioana.pop@valmaxfestival.com` (confirm activities) and `radu.marin@novafizz.com` / `bianca.stan@novafizz.com`.

## Images and uploads

- Show user photos with `<Avatar name imageUrl size />` from `@/ui-components` (initials when there's no photo). Pass the raw `avatarUrl` from the API: `Avatar` and `ProfileHeader` run it through `resolveFileUrl` (`services/api/config.ts`), because backend paths like `/api/files/...` need the API host in front.
- Uploads: pick with `expo-image-picker`, shrink with `expo-image-manipulator` (`ImageManipulator.manipulate(uri).resize(...).renderAsync()` → `saveAsync({ format: SaveFormat.JPEG, compress: 0.8 })`), then send it as `FormData` (see `uploadAvatar` in `users.api.ts`, which also handles web). Both libraries work in Expo Go.
- The Profile photo flow is in `pages/profile/use-avatar-picker.ts`: tap the photo to pick one (or Change / Remove when there is one).

## Friends

- **Player profiles:** tapping a person (photo and names, not their buttons) opens `pages/user-profile/UserProfilePage` (`ROUTES.userProfile(id)`, `/users/<id>`): Profile's `ProfileHeader`, read-only (`isOtherUser` → "Archetype"), from `users.api.ts` `getUserProfile` (`UserProfileApiResponse { user, progress, me }`). It works in every `UserListSection` (`onPressUser`), `UserRow` (`onPress`), squad members (`SquadList`) and leaderboard rows. Pages pass `useOpenUserProfile()` (`hooks/use-open-user-profile.ts`).

- `pages/friends/FriendsPage` (`/friends`, pushed from Profile → My friends; there's no Friends tab) holds three `UserListSection`s: "Friend requests" (hidden when empty), "Your friends", and "Suggested for you" (`GET /api/friends/suggested`, reshuffled each time the screen is shown), plus a search bar and an "Add a friend" row that open `pages/friends/search/FriendSearchPage`. The search page shows suggestions while the box is empty and debounced results (`useDebouncedValue`) while typing.
- `UserListSection` (`@/ui-components`; with `UserRow`, `RowButton` and `asSinglePage`) is the reusable people list, used by Friends and the squad invite screen. Pass `strings` (`title`, `empty`, `showMore`) and `fetchPage(page)` returning a `PageApiResponse<T>` with `T` having a `user`. It renders a non-scrolling FlatList (the page scrolls, so there's no nested-list warning) of one page (10 by default), shows "{title} · {total}", and "Show more" appends the next page. Row buttons go in `renderAction(item, { removeItem, reload })`. Change `reloadKey` to reload it from outside.
- Paged endpoints take `?page=0&size=10` and return `{ items, page, size, totalItems, hasMore }`. Non-paged lists (search, suggestions) are wrapped with `asSinglePage` from `user-list-section`.
- Row parts: `UserRow` and `RowButton` (solid pink `ElevatedButton` variant `pink`, `colors.quest.pink`, no gradient, like the Quests buttons) in `@/ui-components`; friends-only parts in `pages/friends/components`: `RelationshipButton` (Add / Requested / Accept / Friends from a search result's `relationship`), and `ActionRow` (icon row like "Add a friend").
- Initials avatars get a pastel from `colors.avatar` picked by name (same person, same color).

## Festival map

- `src/modules/valmax-map/` is the vendored `valmax-map-rn` module (Nibiru 2026: pan/zoom, fog of war, quests, Hidden Packages, organizer demo drawer). Its `README.md` documents the props and the Spring Boot JSON contract for `/api/map/*`, `/api/tasks/*` and `/api/drops/*`.
- `pages/map/MapPage` renders `<ValmaxFestivalMap />` full-bleed (no `ScreenHeader`: the HUD sits at the status-bar inset, lower when pushed, next to a floating back button), and passes `safeAreaInsets` (top = that HUD offset, the system bottom inset) plus `bottomOverlay`: the floating tab bar's height + gaps (`useTabBarScroll().bottomSpace` minus the safe area), 0 when `pushed`. The map runs under the bar and the HUD, and can always be dragged clear of both; the venue sheet opens in a transparent `Modal` above the bar. Don't rely on the module's hardcoded inset defaults.
- **Data, signed in:** `MapPage` passes `api={new FestivalMapApi()}` (`services/map/festival-map-api.ts`, implements the module's `ValmaxMapApi`). Never flip `USE_MOCK_API`. Without a profile (dev demo session, offline) it passes nothing, so the module uses its on-phone demo backend (`USE_MOCK_API = true`).
  - **Unlocked places and pin XP:** backend (`map.api.ts` `getMapState`, `unlockMapPin`). Walking up to a place pays real XP once; that's on the leaderboard.
  - **Tasks on pins:** the backend's QR tasks and activities with a place, with my status. Ids are `qr:<uuid>` / `activity:<uuid>` (`parseMapTaskId`); they drive the pins' counts. A pin's sheet lists them with the Quests tab's own cards (`renderPinQuests` → `PinQuests`, from the quest board, see "Quests"); without that prop the module's own cards use one button each (`actionLabel`, through `onOpenTask`). Claim / Complete aren't used. **Task XP never goes through the map.**
  - **Hidden packages:** backend too (`claimMapDrop`), one shared set. Walking up to one collects it if nobody was faster, for real XP (`rewardXp × multiplier`, no perks). The demo drawer's crowd bottleneck calls `devSpawnMapDrop` in dev builds and the organizer `spawnMapDrop` otherwise.
  - **The HUD's XP** = pin XP + package XP (map XP), not my total XP and not task XP.
  - **Reset Fog (dev):** `resetMapUnlocks` (`DELETE /api/dev/map/unlocks`). XP already earned stays, and walking up again pays again. Packages are shared, so they stay.
  - **Refresh:** `refreshSignal` changes when the Map tab regains focus and on `TASK_COMPLETED`, `DROP_SPAWNED` and `DROP_COLLECTED`. A task done elsewhere shows as done, and a package appears or disappears for everyone.
- Discovery is location-based, no QR: `useFestivalLocation` follows the GPS (`expo-location`, filtered at 35 m accuracy + EMA-smoothed, 1 s / 1 m), mapped by `utils/gpsCalibration.ts` (5 surveyed GCPs → thin-plate spline, exact fence polygon from the Blender build in `data/grounds.ts`), or a simulated walk (WALK in the HUD: tap/hold the map, arrows/WASD on web; "Walk here (demo)" in a sheet). Off-site shows an OFF-SITE pill; the DEMO drawer's "Anchor GPS here" (10x / 25x / 50x, default 25x, "Re-anchor here") maps real steps from the North Entrance for indoor demos, with an indoor `GPS_ANCHOR` profile (High accuracy, 0.5 s / 0 m, ≤ 150 m, EMA 0.5, 300 ms glide; while anchored the dot is clamped to the map and never frozen as OFF-SITE) while real GPS keeps `GPS_ONSITE` (BestForNavigation, 1 s / 1 m, ≤ 35 m, EMA, 350 ms glide); the drawer's diagnostics line shows fix age, accuracy, OS delay and dropped readings. GPS ticks never set React state (positions and diagnostics are refs read on demand). The player marker has a heading arrow (`hooks/usePlayerHeading.ts`, maths in `utils/headingMath.ts`). In Walk / Demo it follows only the walking direction (compass off). With GPS or anchor it follows the smoothed movement, or after 2 s standing still a circular-EMA compass (6° deadband), with a 600 ms blend when switching. It turns the shorter way round and never sets React state. In Walk Mode a pan only starts after 12 px, so finger jitter doesn't swallow taps. The DEMO drawer's live line shows mode, x / y, GPS ticks and the heading source and angle. Every position goes to `ctl.actions.explore`, which clears a fog trail inside the fence and auto-unlocks pins within real-world metres (30 m landmarks) / collects packages. % DISCOVERED counts only the fence and snaps to 100 at 96 %. Trail and demo-backend state are saved with AsyncStorage (localStorage on web); Reset Fog clears them.
- `fit="auto"`: full-bleed cover on portrait phones (the HUD floats over the map, no black bars, opens centred on the player), the whole map below the HUD on wide screens; max zoom 3.5× the cover size. Only the canvas box pans/zooms (no double-tap; wheel zoom on web). Pan/pinch are explicit UI-thread worklets that only write shared values (pinch re-bases on finger-count changes, pan is one-finger only); React learns the zoom only when a zoom settles (`onZoomEnd`), so a pinch never re-renders anything. The canvas holds only the map, fog (a GPU texture on Android during gestures) and ripples; pins, labels, packages and the player dot live in a screen-space overlay at native scale (crisp on Retina), placed on the UI thread from the camera (`mapCamera.ts`). Text labels: primary landmarks only, decluttered. Minor spots reveal / unlock only their own footprint, clamped by neighbour spacing (`logic/spotFootprints.ts`, `data/spotFootprints.ts`).
- **Backend places:** `GET /api/map/locations` (`services/api/map.api.ts` `getMapLocations`) lists the map's pins as stored in the backend, by the same `pinId` as the pin `id`s in `nibiru_pins.json`. Tasks come with `location: { pinId, name } | null` (activities, QR codes; pop battles have none), which is how a map adapter will put backend tasks on the right pin. The backend keeps a copy of `nibiru_pins.json`, so when you change the pins file, copy it to `backend/src/main/resources/map/` too.
- Selly (`src/selly/`, `expo-audio`): a voiced host. Her briefing card plays once on the first map visit (AsyncStorage flag, cleared by Reset Fog). It has timed Romanian captions, task pills and a camera tour that stops when the user drags or zooms. Afterwards she becomes a co-pilot avatar under the HUD that reacts to landmark unlocks and packages (`ctl.achievements` event log). All audio goes through one module-level channel in `useSellyVoice`: one clip at a time, and old players are always stopped with `pause()` + `release()` (`remove()` alone keeps playing on native). Different reactions queue (one slot, 250 ms gap); the same line is deduped, with a 2.5 s cooldown. `MapPage` passes `active={useIsFocused()}` so she stops off-screen. Clips and avatar are optional files in `assets/selly/` (`require.context`, no code change to swap). Copy and timings are in `sellyScript.ts`; DEMO drawer → Replay Selly Briefing / Test … Voice.
- Day/Night artwork follows the device clock (`hooks/useDayNightVariant.ts`, hours in `DAY_NIGHT` in `config.ts`: day 07:00–19:59). It is checked every minute and when the app comes back to the foreground. The HUD ☀/☾ button pins a theme for the session. DEMO drawer → Map theme → AUTO, or Reset Fog, goes back to local time. Only the base image changes, so pan/zoom, the fog trail and Selly are kept.
- HUD filter chips (ALL, QUESTS, DROPS, categories) are open by default (`filtersOpen` state in `ValmaxFestivalMap`); ≡ hides or shows them, and picking a chip keeps them open. The chips row and the status row (OFF-SITE / ANCHOR / Walk Mode) show together. `hudClearance(topInset, filtersOpen)` places banners, the DEMO drawer and Selly's avatar, which animates to its new spot. The viewport's pan inset always uses the open height, so toggling never moves the map.
- Restaurant Mode (`RESTAURANTE` chip) is a separate layer: it hides every quest, landmark and package marker and shows only the 8 restaurants (`data/restaurants.ts`), with the live average, a full list (sort: Rating / Preț / Nr. recenzii) and a details sheet. You can post your own review (AsyncStorage `valmax-map/restaurant-reviews/v1`). The "Rezumat AI din recenzii" is written on the device by an aspect-based analyzer (`utils/reviewSummaryAi.ts` + `reviewLexicon.ts`; the app has no LLM endpoint), recomputed from every review, with a 500 ms update state. It never touches quests, fog, % DISCOVERED, Selly or BeNibiru. Documented in the module README.
- **Real AI (Gemini):** `MapPage` passes `ai={valmaxAi}` (`services/ai/valmax-ai.ts`) and `hostContext` (lineup + coins, `pages/map/use-concierge-host-context.ts`).
  - The client calls the adminpanel proxy `POST /api/valmax-ai/restaurant-summary` and `/concierge` at `EXPO_PUBLIC_AI_API_URL`, or the Metro host's port 3000, with a 7.5 s timeout. Start it with `npm run dev` in `adminpanel/`; the key comes from `GEMINI_API_KEY` or `backend/.env`.
  - Restaurant summaries come from Gemini (cached, re-queried on a new review), or from the local analyzer with an "AI Offline" badge.
  - Selly's map avatar opens **Selly Live**: a chat with spoken Romanian answers (`expo-speech`) and stop cards. "Arată planul pe hartă" draws numbered beacons and a dashed route in any filter mode. With no proxy or key, a deterministic, context-grounded fallback answers instead. The details are in the module README.
  - Selly's copy says "Nibiru Arena", never "Main Stage". The recorded `briefing.mp3` still says "Main Stage" until it's re-recorded.
- The module keeps its own neon palette and file layout. App style rules (tokens, `@/` imports) don't apply inside it. Local patches: `StyleSheet.absoluteFillObject` → `absoluteFill` (removed in RN 0.88); the location-based discovery, compact HUD and viewport rework above (documented in its README); `onOpenTask` + `FestivalTaskDto.actionLabel` (one host-run button per task; the sheet closes first, since it's a Modal) and `refreshSignal`; `focusPin` (glide to a pin and open it).

## BeNibiru

- A BeReal-style prompt: a dual photo (back + front camera) shared with friends as a view-once Instant. Copy is Romanian. Timings, copy and rewards are in `constants/benibiru.ts` (`BENIBIRU`, `BENIBIRU_COPY`, `BENIBIRU_REWARDS`).
- **State:** the persisted `store/benibiru` slice holds:
  - `cycle`: `{ id, triggerAt, completedAt, dismissed }`;
  - `mine`: my latest Instant;
  - `friends`: friends' Instants, seeded with 3 demo friends from `demo-instants.ts`;
  - `viewedIds` and `claimedRewardKeys` (`CAPTURE:<cycleId>` / `SHARE:<cycleId>`, from `rewardKey` in `utils/benibiru-cycle.ts`).
  Renaming this field bumped the root persist `version` to 2, with a migration that drops older BeNibiru state.
  Photos are `{ kind: 'uri' }` (camera files) or `{ kind: 'scene' }`, drawn by `pages/benibiru/components/ScenePhoto` (SVG festival scenes, used for demo friends and the demo capture). Cycle maths is in `utils/benibiru-cycle.ts`.
- **Cycle:** `components/benibiru/BeNibiruProvider` wraps the root Stack, inside `ToastProvider`, and is on only while signed in.
  - Its `use-benibiru-cycle` starts a cycle that triggers 45–90 s later and is live for 2 minutes.
  - After a capture, or once the 2 minutes run out, the next cycle starts after a 30-minute cooldown.
  - Timers re-check at each boundary, at least once a minute, and when the app comes back to the foreground.
  - While a cycle is live and not dismissed, it draws `BeNibiruBanner` (⚡ TIME TO BeNibiru!, countdown, Fă poza / Mai târziu) through `WindowOverlay`. On iOS that's `FullWindowOverlay`, so the banner also shows over native modals. It's hidden on `/benibiru/*` routes.
- **Notifications:** `services/notifications/benibiru-notifications.ts` (a no-op `.web.ts` on web) uses local notifications only, never push tokens, so it works in Expo Go.
  - One scheduled request (id `benibiru-cycle`), on the Android channel `benibiru-alerts` (MAX importance, vibration, sound).
  - The handler hides BeNibiru alerts while the app is `active`; the in-app banner shows instead.
  - Tapping a notification opens the capture screen, through `addNotificationResponseReceivedListener` or, on a cold start, `getLastNotificationResponse()` followed by a clear.
  - Publishing a capture cancels and dismisses the notification.
- **Capture:** `pages/benibiru/use-dual-capture.ts` takes the back photo, flips to `facing="front"` (waits for `onCameraReady` or 800 ms, then 600 ms to settle) and takes the front one. A failed shot falls back to a demo scene.
  - Without a camera (web, simulator, permission denied), `CameraFallback` offers "Generează BeNibiru demo"; the viewfinder also has a Demo button.
  - The capture is published automatically, locally (friends-only; there's no Instants backend yet).
- **Rewards:** two kinds, each at most once per cycle (not per photo), so retakes and the Demo button can't farm.
  - `CAPTURE`: +50 coins and +100 XP. `CapturePreview` claims it as soon as a fresh capture is published, and again for an unclaimed earlier one (offline before). Toast: "BeNibiru publicat pentru prieteni!".
  - `SHARE`: +100 coins and +150 XP, the "Distribuie pe Social Media (Bonus …)" CTA. It's claimed only on a confirmed share; `shareDualPhoto(card, signal)` returns a `ShareOutcome` (`shared | cancelled | confirm | failed`):
    - iOS (`share-dual-photo.ts`): the card rendered by `react-native-view-shot`, sent with RN `Share.share({ url, message })`; only `Share.sharedAction` counts.
    - Android (`.android.ts` + `share-handoff.ts`): `expo-sharing` gives no cancel flag and resolves only once Valmax is in front again, and the chooser itself pauses the app (`AppState` `background`). So it adds up the time spent away: at least `BENIBIRU.shareMinAwayMs` (3 s: chooser plus about 2 s in the other app) counts as shared. After each return it waits `shareHandoffWaitMs` (800 ms) in case of a chooser flicker; otherwise it's cancelled. A long hesitation in the chooser followed by Back can still pass.
    - Web (`.web.ts`, never imports view-shot): `navigator.share`, where `AbortError` means cancelled. Without it (desktop), it copies the post text and returns `confirm`, and `CapturePreview` asks "Am distribuit?" in a `ConfirmDialog`.
    - Cancelled shows the "Distribuire anulată — …" toast and never calls the API, so the CTA stays claimable. `CapturePreview` aborts an unfinished share when it unmounts (no leftover listeners or late rewards).
  - Both go through the `claimReward(type, instant)` thunk → `POST /api/benibiru/rewards { type, cycleId, captureId }`. The key is marked claimed before the request; a 409 `reward_already_claimed` counts as claimed.
  - Any other failure (offline, server down) releases the key. The preview's reward row then shows Reîncearcă, and the share CTA can be tapped again. Publishing and the preview never wait for the server.
  - In a demo session (no user), rewards are local only, with the same toasts and status.
  - `use-benibiru-rewards.ts` tracks pending and failed per type and shows the toasts. Reset Demo clears `claimedRewardKeys` and starts a new cycle.
- **On Home:** `pages/home/components/benibiru-instants` (`BeNibiruInstants`) is a row on Home, right under the progress hero (where the archetype card was; the archetype now shows only on Profile's header and `/archetypes`):
  - my status pill (active, or "Fă BeNibiru");
  - one bubble per friend's Instant: a cyan→pink ring and "Instant nou · 1x" while unopened; a grey ring and "Deschis" once viewed, and tapping a viewed one only shows a toast.
  - The viewer plays Instants like Instagram Stories. It queues every unopened Instant, starting with the tapped one (`unopenedQueue` in `utils/benibiru-instants.ts`, the same order as the row), with one progress segment each and a 6 s timer.
  - `TapZones`, drawn inside `DualPhotoCard`'s `overlay` slot, below the PiP: tapping the right 65 % marks the Instant viewed and skips to the next one; tapping the left 35 % restarts the timer (a viewed Instant never reopens). When the timer ends, it marks the Instant viewed and moves on.
  - After the last one, or on ✕, it closes; the Instant on screen is marked viewed when the viewer unmounts. A `closing` ref stops a timer that fires during the close animation from going back twice. If the tapped Instant is already viewed, the viewer closes with a toast.
- The capture screen's shutter is `ShutterButton`: a fixed 76×76 `Pressable` in an absolute bar above the safe area. Don't put `PressableScale` in a row whose height is bounded: its inner `flexGrow: 1` fills the available height and stretches it into a tall bar.
- **Demo triggers:** Developer menu → BeNibiru, and the map's DEMO drawer (`MapPage` passes `demoActions`, which the map module renders generically through `MapDemoActionGroup`). Three actions:
  - Trigger BeNibiru Now;
  - Notify BeNibiru in 5s (with a toast);
  - Reset Demo Instants: a new cycle, fresh demo friends, and no viewed or rewarded ids.
- Toasts: `useToast()` from `components/toast/ToastProvider` (`{ title, message?, tone: 'info' | 'success' | 'reward' }`), one at a time at the top.

## Squads

- `services/api/squads.api.ts`: `getMySquad()` (returns `null` when not in a squad), `createSquad(name)`, `joinSquad(code)`, `leaveSquad()`, `removeSquadMember(userId)`, `deleteSquad()`. Types `SquadApiResponse` / `SquadMemberApiResponse` are in `api.types.ts`. Max 6 members (`maxMembers`), one squad per user.
- Profile shows the squad: `ProfilePage` is one ScrollView (title bar, `ProfileHeader`, then a content column with `gap: 16`) whose first content item is `components/my-squad/MySquad`. That card has the "YOUR SQUAD · n/6" header, the name and the current multiplier, then `SquadList` (non-scrolling FlatList of `SquadMemberRow`: avatar, name, @username, Leader badge, or Kick for the leader, which opens a `ConfirmDialog`), `SquadInviteButton` (opens `/squad/invite`; disabled and reads "Squad is full" at the limit), `MultiplierTiers`, and red `SquadExitButtons`: Leave squad for every member (leader too) and Delete squad for the leader. Both open one `ConfirmDialog` from `use-squad-exit-dialog.ts` whose text says what happens (a leader hands over, the last member deletes the squad, delete removes everyone); it waits for `useMySquad().leave` / `.deleteSquad` with a spinner (not optimistic, the whole card changes), then the card reloads into the empty state. Data comes from `useMySquad()`, which reloads when the tab is focused.
- XP multiplier: the backend sends the whole table (`squad.multiplierTiers`). The app highlights the applying tier with `activeTier()` from `pages/profile/squad-multiplier.ts` (highest `minMembers` reached, x1.0 below the first) and formats it with `formatMultiplier()`. Never hardcode multiplier numbers in the app.
- Removing things (kick, and later unfriend, delete, …) is optimistic, as in `useMySquad.kick`: update the UI at once, call the API, put the old state back with an error on failure, then refetch to match the server. Never add timed delays before refetching: the backend commits before it responds, so the next GET already sees the change.
- Invite screen `pages/profile/squad-invite/SquadInvitePage` (`/squad/invite`): search plus a paged `UserListSection` of `GET /api/squads/me/invitable` (your friends not in your squad) and an "n spots left" line. Rows with `canInvite` get `InviteFriendButton` (Invite → Invited, which sends an invite; they join by accepting). `ALREADY_INVITED` shows "Invited". `IN_SQUAD` shows no button, just a red note "Already in a squad" under the username (`UserRow` `note` with `tone: 'error'`, via `UserListSection` `getNote`).
- Not in a squad: `MySquad` shows "No squad yet" in the squad-name style and two buttons side by side: **Create squad** (`CreateSquadSheet`, name 1-40 chars) and **Join with code** (`JoinSquadSheet`, code; case and a `VALMAX-` prefix are fine). Both are thin configs of `components/single-field-sheet/SingleFieldSheet` (one field + submit, resets on open, API field/code errors shown under the field) and call `useMySquad().create` / `.join`, which switch the card to the squad. Drawers use `BottomSheet` from `@/ui-components` (slides up over a scrim, stays above the keyboard, `showCloseButton` adds a ✕ left of the title). It also lists pending invites (`useMySquad().invites`, from `GET /api/squads/invites`) as `SquadInviteRow`s with ✕ (optimistic decline) and Accept, which joins and switches the card to the squad.

## Quests

- `pages/quests/QuestsPage` (Quests tab) shows `GET /api/quests` (`quests.api.ts` `getQuestBoard`): every playable task (QR, activity, pop battle) with my `status` (`AVAILABLE | IN_PROGRESS | COMPLETED | LOCKED` + `lockReason`), plus totals and today's battles. `use-quest-board.ts` loads it (and the wheel, for the daily row) on focus and again on the socket's `TASK_COMPLETED` / `BATTLE_FINISHED`; a quest that turned completed since the last load triggers `QuestCelebration`.
- The screen splits the board in `sections()`: featured (`FeaturedQuest`), limited-time with live countdowns (`LimitedQuestCard`, `endsAt` set), daily (`DailyStrip`: spin + battle charges), the main list (`QuestCard`, expandable, with `QuestFilterBar` filters and a cycling sort), discover (`SecretQuestCard` for undiscovered secrets, `BattleQuestCard` for 1v1 battles) and the completed shelf. Each quest shows in exactly one section.
- Actions never fake anything: they route to the existing flows (`quest-meta.ts` `primaryAction`): QR → scanner, activity → `ROUTES.activity` (QR for staff), battle → host / scan to join, hearing check → `ROUTES.hearing`, daily spin → wheel.
- Look: `colors.quest` (white cards on the light background, graphite in dark), pink accent, sky-blue secondary, no purple, no gradients. The starfield behind the header shows in dark mode only; orbit lines are thin SVG, not glow.
- The same quests live on the map: each quest's `pinId` (its `MapLocation.pinId`) is a `nibiru_pins.json` pin id. Signed in, `MapPage` passes the map `renderPinQuests`, so a pin's sheet lists `PinQuests`: the Quests tab's own `QuestCard` / `SecretQuestCard`. Their `onAction` gets the map's `leave(go)`, which closes the sheet (a Modal) and navigates once it's gone. Quests without a pin (pop battles, hearing checks) aren't on the map.
- **Show on map:** an expanded `QuestCard` with a `pinId` has an outline "Show on map" button under its action (not on the map's own sheet: `PinQuests` passes `showOnMap={false}`). It navigates to `ROUTES.mapPin(pinId)` (`/map?pin=<id>&at=<now>`); the map route turns that into `focusPin`, and the module (`focusPin` prop) glides to the pin at zoom 2.4 and opens its sheet once per `key`, after a short wait for layout.
- The venue / package sheet (`VenueBottomSheet`) is drawn in solid colours from a `SheetPalette` (`sheetPalette.ts`; default: neutral dark). `MapPage` passes one built from `colors.quest`, so in light mode it's the app's light background with white cards, and graphite in dark: no gradients, glow, italics or all-caps there. Its own `TaskCard` (used without `renderPinQuests`, e.g. the demo session) follows the same palette.

## QR tasks

- A task QR holds `valmax://tasks/qr/<token>`. Route `app/tasks/qr/[token].tsx` → `pages/tasks/qr/TaskSuccessPage`, which sends the token to `POST /api/tasks/qr/complete` (`tasks.api.ts` `completeQrTask`) and shows the XP earned (squad bonus noted), "Already completed" or the error. The app never decides success itself. `useCompleteQrTask` sends once per token, since the server answers `already_completed` to a repeat.
- That route sits outside the auth guards, so a link opened while signed out shows "Log in to complete this task" instead of being dropped; the request is sent once signed in.
- In-app scanner: `pages/tasks/scan/ScanTaskPage` (`/tasks/scan`, full-screen modal, Scan button in Home's top bar) uses `expo-camera` (works in Expo Go; the camera permission text is in `app.json`). `utils/task-links.ts` `parseTaskLink()` recognizes `tasks/qr/<token>` (opens `TaskSuccessPage`) and `tasks/activity/claim/<code>` (opens the staff confirm screen) in `valmax://`, `exp://…/--/` or `https://` forms. Phone-camera deep links (`valmax://`) only work in a dev or store build; use the in-app scanner in Expo Go.
- Task QR codes are a dev tool: Settings → Developer menu → Task QR codes (`pages/settings/developer/task-codes/TaskCodesPage`, route `/settings/developer/task-codes` in the `__DEV__` group, row shown only while signed in; dev-only `GET /api/dev/tasks/qr/codes`, any signed-in user) with a QR per task to show and scan from another phone. The QR's link comes from `qrTaskLink(qrToken)` (`utils/task-links.ts`, `Linking.createURL`), not the backend's `link`: in Expo Go it's `exp://<dev-machine>:8081/--/tasks/qr/<token>`, which the phone camera opens in Expo Go (same Wi-Fi as the dev server); in a build it's `valmax://tasks/qr/<token>`. Codes shown in Expo Go only work while that dev server runs, so print real ones from a build. QR colors are `colors.qr` (dark on white in both modes: inverted QRs don't scan).
- Result screens use `Outcome` from `@/ui-components` (big icon, title, subtitle, buttons). Task completions also use `pages/tasks/components/TaskReward` ("Task completed!", +XP, squad bonus, level, Done).

## Activities and the socket

- Player: `pages/tasks/activity/ActivityQrPage` (`/tasks/activity/<taskId>`, entry for now: Developer menu → Activities). It calls `startActivity` and shows the one-time QR (`activityClaimLink(claimCode)`, `colors.qr`) with a 15-minute countdown (`useCountdown`) and "Get a new code" once expired.
- Staff: scanning a player's QR in the in-app scanner (or its link) opens `StaffClaimPage` (`/tasks/activity/claim/<code>`). It shows the preview (avatar, name, activity, points), then Confirm → "Confirmed!" with "Scan the next player". Server errors (not staff, expired, used, own QR) show as messages.
- Socket: `services/realtime/task-socket.ts` keeps one WebSocket to `<API_HOST>/ws` while signed in (`useTaskSocket` in the root layout). It authenticates with the access token as its first message, and a 1008 (rejected token) triggers one API call to refresh it. It reconnects with backoff (1 s up to 30 s) and immediately when the app returns to the foreground. `onSocketEvent` / `onSocketReady` subscribe.
- `TASK_COMPLETED` (staff confirmed my activity) opens `ActivityResultPage` (`/tasks/activity/session/<sessionId>`) from anywhere in the app. That page loads the session from the server, so it also works after a missed event. Done → `router.dismissTo(home)`.
- Sockets miss events while down. Any screen waiting for one must re-check the server on `onSocketReady` and on returning to the foreground (see `use-activity-claim.ts`). No push notifications: a closed app gets nothing (decided; no dev build / Firebase).
- Handle only the event types you mean: `SocketEventApi` is a union of task, battle and social events, so check `event.type` explicitly (never "anything but X"). To react inside a component, use `useSocketEvent(types, handler)` (`hooks/use-socket-event.ts`).

## Notifications

- Friend and squad events from the socket (`FRIEND_REQUEST`, `FRIEND_REMOVED`, `SQUAD_INVITE`, `SQUAD_KICKED`, `SQUAD_DELETED`) become notifications in `useSocialNotifications` (root layout, signed in). The text and where a tap goes (Friends or Profile) are in `utils/social-notification.ts`; add a case there for a new kind.
  - **App open:** `showInAppNotification` (`services/notifications/in-app-notifications.ts`) → `components/NotificationBanner` (root layout): slides down under the status bar, hides after 4 s, tap opens the `href`, a newer one replaces it.
  - **App in the background:** `showPhoneNotification` (`services/notifications/phone-notifications.ts`, `expo-notifications` local notifications, works in Expo Go). Permission is asked once at sign-in. Only while the OS keeps the app and socket alive (minutes on Android, less on iOS); not on web.
- Screens showing that data reload live: Friends on `FRIEND_REQUEST` / `FRIEND_REMOVED`, Profile's squad section on the three squad events (`useSocketEvent`).

## Pop battles

- **Entry:** Profile → Games → Pop battles (a `SettingsSection` under the squad) opens `pages/battles/pop/PopBattlesPage` (`/battles/pop`, `ROUTES.popBattles`, signed-in group). It lists the variants and "n of 3 battles left today" (`battles.api.ts`). Pop battles have no map place (`location`): they're played between two players anywhere.
- **Host:** `pages/battles/pop/HostBattlePage` (`/battles/pop/host/<taskId>`, hook `use-host-battle.ts`). One `hostPopBattle` call, then the join QR (`battleJoinLink`, `colors.qr`) with a 2-minute countdown, "Get a new code" and Cancel.
  - It opens the battle on the socket's `BATTLE_STARTING`, or on re-checking `getPopBattle` after a reconnect or return to the foreground.
  - Leaving without cancelling is fine: the code expires.
- **Opponent:** Home's Scan reads the battle QR (`parseTaskLink` kind `battleJoin`) and opens `JoinBattlePage` (`/battles/pop/join/<code>`). It joins once and replaces itself with the battle.
- **Battle:** `PopBattlePage` (`/battles/pop/<battleId>`, swipe-back off). The logic is in `use-pop-battle.ts`:
  - **Taps:** counted locally in a ref (`PopBubble` counts on `onPressIn`: a drawn soap bubble (`BubbleArt`, SVG: clear body, pink → purple → cyan rim, glints) squashes, and a copy bursts outwards with droplets in 220 ms, restarted on every tap; only the squash with reduced motion; light haptic). **Never one request per tap.**
  - **Reporting:** the running total goes up every second, at once on reaching the target, and once more when time is up.
  - **Time:** phases (countdown → playing → deciding → finished) come from the server's `startsAt`/`endsAt` plus the offset from `serverNow`, not the phone's clock.
  - **Updates:** the opponent's bar and the result come from `BATTLE_PROGRESS`/`BATTLE_FINISHED`. Each report's response and a reload on reconnect, on foreground, and 2 s after the end cover missed events.
  - **Result:** "You won!" / "You lost" / "It's a draw!", with both counts and the XP. Done → `dismissTo(home)`.

## Leaderboard

- Profile's sections, top to bottom: hero (its archetype opens `/archetypes`), squad, Friends ("My friends" → `router.push(ROUTES.friends)`), Leaderboard, Games. There's no Account section (email and the Settings row are gone; Settings is the gear in the header).
- Profile → Leaderboard (a `SettingsSection` under the squad, above Games) opens `pages/leaderboard/LeaderboardPage` (`/leaderboard`, `ROUTES.leaderboard`, signed-in group).
- `SegmentedControl` at the top: **Daily** (XP earned today, the default) / **Festival** (all XP). Below it, "Your place" (`#rank · XP`, or a nudge while I have none on that board), then the top 50 (`LeaderboardRow`: rank, with a filled badge for the top 3; avatar; name; XP; my row tinted).
- **Fetched only when shown** (`use-leaderboard.ts`): on open, on each tab switch and on returning to the screen (`useLoadOnFocus`). No polling and no socket. Each tab keeps its last result on screen while it refreshes; an error only replaces a tab that has nothing to show.
- `leaderboard.api.ts` `getLeaderboard(period)`. Types: `LeaderboardApiResponse`, `LeaderboardEntryApiResponse`, `LeaderboardPeriodApi`.

## Hearing check

- A daily listening test ("digits in noise"): a steady hiss with three spoken digits over it; the player types them. All three right → the next voice is 2 dB quieter, else 2 dB louder; 10 rounds (~1 min). The score is the average level from round 4 on (speech reception threshold, dB SNR, lower is better). Because it's a ratio between two sounds from the same speaker, it works with headphones or the phone speaker. The maths is in `utils/digits-in-noise.ts` (`DIN`, `nextSnr`, `speechThreshold`, `compareScores`: after − before, ±1 dB counts as the same).
- **Schedule (backend-enforced, see backend rules):** "before" 12:00–18:00, "after" the next morning 06:00–12:00 (3 h cooldown), once per cycle (resets at 12:00), no "after" without that afternoon's "before". Each test's score goes to the backend with the cycle's day (`hearing.api.ts` `submitHearingResult`).
- **Audio:** fixed files in `assets/audio/hearing/` (`digit-0…9.wav` without 7, `noise.wav`, 3.6 s; digits 6 dB louder than the noise, so full digit volume = +6 dB). `pages/tasks/hearing/din-player.ts` (`DinPlayer`, `expo-audio`) keeps one player per file and plays a round: the hiss, digits at 0.6 / 1.5 / 2.4 s with `digitVolume(snr)`. The files come from `scripts/hearing-audio/` (`tts_digits.ps1`: Windows' offline voice; `build_hearing_audio.py`: trim, level-match, speech-shaped noise). To use a real voice, record `raw_<digit>.wav` (22.05 kHz mono 16-bit) and run the Python script.
- **Screen:** `pages/tasks/hearing/HearingTaskPage` (`ROUTES.hearing(taskId)`, opened from the quest board): overview (what it is, how it works, the two tests and their status, the next action or when to come back, the comparison once both are done) → setup (headphones or phone speaker, "Play a sample") → the test (`HearingTest`: "Round n of 10", "Listen…", then `DigitsAnswerSheet`, a `BottomSheet` with a number-pad `TextField` for the 3 digits that can't be dismissed; "Stop the test" saves nothing) → `HearingSaved` (score, XP, comparison after the "after" test). All copy is in `hearing-strings.ts`, written for players who've never heard of the test. Answers are never marked right or wrong.
- **Developer menu → Hearing check** (`DevHearingPage`, signed in): finds the first hearing check on the quest board and opens it with `timeLimits={false}` (dev endpoints: no windows or cooldown), plus "Start over" (`devResetHearingCheck`).
