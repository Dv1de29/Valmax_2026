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
  components/   Reusable UI. Generic primitives in components/ui/.
  features/     Feature modules once a feature grows past ~2 files:
                features/<name>/{components,hooks,api.ts,types.ts}
  hooks/        Shared hooks (use-*.ts).
  api/          Backend client: client.ts (fetch wrapper + base URL) and one file per resource.
  constants/    Theme (colors, fonts, spacing) and app-wide constants.
  utils/        Pure helper functions, no React.
```

- Keep screens in `src/app/` thin: they compose components and call hooks. Business logic, data fetching and state go in hooks or `features/`.
- Import with the `@/` alias (`@/components/...`), never long `../../` paths.
- Platform-specific variants use suffixes: `foo.tsx`, `foo.web.tsx`, `foo.ios.tsx`.

## Code style

- Files and folders are `kebab-case` (`user-card.tsx`, `use-auth.ts`). Components are `PascalCase` named exports (`export function UserCard`). Hooks are `useX`.
- TypeScript is strict. No `any`; use `unknown` and narrow it. Export the types other files need.
- Function components only. Props type sits next to the component (`type UserCardProps = {...}`).
- Styling: `StyleSheet.create` at the bottom of the file. Colors come from the theme (`useTheme()` / `ThemedText` / `ThemedView`), never hardcoded hex values in components. Add new colors to `src/constants/theme.ts` for both light and dark.
- One component per file, except tiny private helpers. Split a file once it passes ~200 lines or does two things.
- Keep state local first. Lift it or move it to context only when two or more distant components really share it. No global state library unless the app clearly needs one.
- Handle loading, empty and error states for anything that fetches data.

## Calling the backend

- All requests go through `src/api/client.ts`, which reads `process.env.EXPO_PUBLIC_API_URL`. Don't call `fetch` directly from components.
- One file per backend resource (`src/api/users.ts`) exporting typed functions (`getUser(id): Promise<User>`). The TypeScript types match the backend DTOs.
