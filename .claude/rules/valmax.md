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
  app/          Routes only (Expo Router). One file = one screen. _layout.tsx = navigator.
  components/   App-specific building blocks (tabs, themed text/view, layout pieces).
  ui-components/ Custom design-system components (ElevatedButton, ...). One folder per
                component: <name>/{Component.tsx,styles.ts,index.ts}; re-export it from
                ui-components/index.ts and import from `@/ui-components`.
  features/     Feature modules once a feature grows past ~2 files:
                features/<name>/{components,hooks,api.ts,types.ts}
  hooks/        Shared hooks (use-*.ts).
  services/api/ Backend client (axios): config.ts, client.ts, api-error.ts, api.types.ts,
                and one <resource>.api.ts per backend resource.
  store/        Redux Toolkit + redux-persist (AsyncStorage). One folder per slice:
                store/<name>/<name>.slice.ts (+ <name>.thunks.ts for async work).
  theme/        Semantic color tokens (colors.ts). Read via useColors().
  constants/    Fonts, spacing, layout constants (no colors).
  utils/        Pure helper functions, no React.
```

- Keep screens in `src/app/` thin: they compose components and call hooks. Business logic, data fetching and state go in hooks or `features/`.
- Import with the `@/` alias (`@/components/...`), never long `../../` paths.
- Platform-specific variants use suffixes: `foo.tsx`, `foo.web.tsx`, `foo.ios.tsx`.

## Code style

- Files and folders are `kebab-case` (`user-card.tsx`, `use-auth.ts`). Components are `PascalCase` named exports (`export function UserCard`). Hooks are `useX`.
- TypeScript is strict. No `any`; use `unknown` and narrow it. Export the types other files need.
- Function components only. Props type sits next to the component (`type UserCardProps = {...}`).
- Styling: `StyleSheet.create` at the bottom of the file. Never hardcode hex values in components.
- One component per file, except tiny private helpers. Split a file once it passes ~200 lines or does two things.
- Keep state local first. Move it to a Redux slice in `src/store/` when several screens share it or it must survive an app restart.
- Handle loading, empty and error states for anything that fetches data.

## Theme and colors

- Colors come from semantic tokens in `src/theme/colors.ts` (`SemanticColors`, light + dark). Read them with `const colors = useColors()` and use them by role: `colors.text.primary`, `colors.surface.background`, `colors.cta.primary`, `colors.accent.solid`, `colors.negative.text`, and so on.
- To restyle the app, change the values in `theme/colors.ts`. A new token goes in the `SemanticColors` interface and in both `lightColors` and `darkColors`.
- Light or dark mode comes from `useColorScheme()` in `@/hooks/use-color-scheme`. It follows the user's choice (the persisted `settings.appearance`: system, light or dark), with `system` resolved to the phone's mode. Never import `useColorScheme` from `react-native`, because it ignores the user's choice.
- `AppearancePicker` (`@/components/appearance-picker`) is the ready-made light/dark/system switch for a Settings screen.
- `ThemedText` (`themeColor`: a `text` token, e.g. `"secondary"`) and `ThemedView` (`type`: a `surface` token, e.g. `"top"`) read the same tokens. `src/constants/theme.ts` holds only fonts, spacing and layout constants, no colors.

## Calling the backend

- All requests go through the helpers in `src/services/api/client.ts` (`getRequest`, `postRequest`, ...). The base URL comes from `config.ts` (`EXPO_PUBLIC_API_URL` + `/api`). Never call `fetch` or axios directly from components.
- One `<resource>.api.ts` per backend resource exporting typed functions (`getUser(id): Promise<UserApiResponse>`). Paths are relative to `/api` (`/users/${id}`).
- Request/response types go in `api.types.ts` and mirror the backend DTO records exactly.
- Every failure rejects with `ApiError`. Show users `apiErrorMessage(error, fallback)`. Check `error.isNetworkError` for offline, `error.code` for the backend's error code (`not_found`, `validation_failed`, ...), and `error.fieldErrors` for per-input form messages.

## App state and persistence

- Global state is Redux Toolkit in `src/store/`. In components, read with `useAppSelector(selectX)` and write with `useAppDispatch()(action(...))`, both from `@/store`. Never use plain `useSelector` or `useDispatch`.
- Persisted with `redux-persist` on AsyncStorage. To persist a slice, add its key to `whitelist` in `src/store/index.ts`. If you change a persisted slice's shape incompatibly, bump `version` or add a migration.
- Only pure-JS libraries or modules included in Expo Go (no native build). Don't add MMKV or other native storage.
- AsyncStorage is not encrypted: no tokens or passwords in Redux or `storage`. Use `expo-secure-store` for secrets.
- For one-off values the UI doesn't read through Redux, use `storage.get/set/remove` from `@/store/storage`.
