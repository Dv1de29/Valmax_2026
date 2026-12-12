# HackStage 2026 — Valmax

Hackathon monorepo with two projects:

| Folder     | What                                   | Stack                                              |
|------------|----------------------------------------|----------------------------------------------------|
| `Valmax/`  | Mobile app (iOS / Android / web)       | Expo SDK 58, Expo Router, React Native, TypeScript |
| `backend/` | REST API consumed by the app           | Spring Boot 4, Java 17, Maven (wrapper)            |

Project-specific rules live in `.claude/rules/valmax.md` and `.claude/rules/backend.md`.

## How we work

- **Speed over ceremony.** This is a hackathon. Ship working features fast; skip slow checks unless they are the cheapest way to catch a real problem.
- **Still clean and scalable.** Fast does not mean sloppy. Think before writing: small focused files, clear names, no copy-paste duplication, no dead code, no speculative abstractions. Code should be easy for a teammate to extend tomorrow.
- **Do the simplest thing that fits the existing structure.** Follow the patterns already in the codebase before inventing new ones. If a new pattern is needed, introduce it once, cleanly, and reuse it.
- **Don't over-verify.** No linting on every change. Run the quick check listed in each project's rules only when you changed something that could break the build (types, signatures, imports, config).
- **Ask only when blocked.** Pick sensible defaults, state them briefly, keep moving.
- **Don't add dependencies casually.** Prefer what is already installed; a new library needs a real reason.

## App ↔ backend contract

- All backend endpoints live under `/api` (e.g. `GET /api/health`). Except `/api/auth/*` and `/api/health`, they need `Authorization: Bearer <access token>`, which the app client adds automatically.
- JSON in, JSON out. Field names in `camelCase` on both sides.
- Errors return a JSON body `{ "error": "<code>", "message": "<human text>" }` with a proper HTTP status.
- When you add or change an endpoint, update the matching type in `Valmax/src/services/api/api.types.ts` and the call in its `<resource>.api.ts` in the same task, so the two sides never drift.
- The app reads the backend URL from `EXPO_PUBLIC_API_URL` (e.g. `http://192.168.x.x:8080` for a physical device, `http://10.0.2.2:8080` for the Android emulator).

## Git

- Commit only when asked. Small commits with clear messages.
- Never commit secrets, `.env` files, `node_modules/`, or `backend/target/`.
