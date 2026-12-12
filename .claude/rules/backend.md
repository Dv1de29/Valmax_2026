---
paths:
  - "backend/**"
---

# Backend (Spring Boot) rules

Spring Boot 4.2, Java 17, Maven. Always use the wrapper from `backend/`: `./mvnw` (bash) or `.\mvnw.cmd` (PowerShell). Maven is not installed globally.

## Verification: keep it fast

- Quick check after code changes: `./mvnw -q compile`. That's usually all you need.
- Run tests (`./mvnw -q test`) only when you changed logic that has tests, or when asked. Don't run the full `package` build for routine changes.
- Don't start the server yourself unless asked; the developer runs `./mvnw spring-boot:run` (DevTools restarts it on changes).
- Add a dependency only when it's needed. Spring Boot manages versions, so leave `<version>` off starters.

## Structure: package by feature

```
com.example.backend
  BackendApplication.java
  common/            Shared stuff: error handling, config (CORS, etc.), base exceptions
  <feature>/         e.g. user/, product/
    UserController.java    HTTP only: map request -> service call -> response
    UserService.java       Business logic, transactions
    UserRepository.java    Data access (once a database is added)
    User.java              Entity / domain model
    dto/                   Request/response records (CreateUserRequest, UserResponse)
```

- Keep controllers thin: no business logic, no repository calls.
- Group a new feature into its own package. Don't create global `controllers/` or `services/` packages.

## Code style

- Constructor injection only, with `private final` fields. No `@Autowired` on fields. No Lombok.
- DTOs are Java `record`s. Never return entities from controllers; map to response records.
- Validate input with Jakarta Validation (`@Valid` on the request body, plus `@NotBlank`, `@Size` and so on on record components).
- Base routes: `@RequestMapping("/api/<resource>")` with plural nouns (`/api/users/{id}`). Return proper statuses: `201` for created, `204` for no content, `404` when not found.
- Errors: throw from services: `NotFoundException` (404), `ConflictException` (409), `BadRequestException` (400), or a new `ApiException` subclass in `common/error/` for other cases. `GlobalExceptionHandler` turns these, plus validation and Spring MVC errors, into `ErrorResponse { error, message, fields? }` JSON. Exception messages are sent to the client, so keep them user-safe. Unexpected exceptions become a generic 500 and are logged. Don't use `try/catch` in controllers.
- Configuration goes in `src/main/resources/application.properties`. Use `@ConfigurationProperties` records for groups of settings. No secrets in the repo; use environment variables.
- Small methods, descriptive names, no commented-out code. Use `Optional` for "may not exist" return values, never as a field or parameter.
- When an endpoint changes, update the TypeScript types and API call in `Valmax/src/services/api/` too (see the root CLAUDE.md).

## Database and entities

- Dev database is H2 in PostgreSQL mode, stored in `backend/data/` (git-ignored). Tests use an in-memory H2 (`src/test/resources/config/application.properties`). The H2 console is at `/h2-console`. Moving to PostgreSQL later means swapping the `h2` dependency for `org.postgresql:postgresql` and changing `spring.datasource.*`.
- Schema: `ddl-auto=update` for now, so Hibernate creates tables and adds columns from the entities. Before there is real data, switch to Flyway migrations (`src/main/resources/db/migration/V1__init.sql`, …) and set `ddl-auto=validate`.
- Current model (one package per feature):
  - `user/User` (`users`)
  - `auth/RefreshToken` (`refresh_tokens`)
  - `friendship/Friendship` (`friendships`, one row per user pair)
  - `map/MapLocation` (`map_locations`, `x`/`y` are 0..1 fractions of the map image)
  - `task/Task` (`tasks`), `task/TaskSession` (`task_sessions`), `task/TaskSessionMember` (`task_session_members`). Solo and group attempts are both sessions.

Entity rules:
- Extend `common/persistence/BaseEntity`, which gives a UUID `id`, `createdAt`/`updatedAt` (UTC `Instant`) and `version` (optimistic locking). Don't redeclare these fields.
- Table names are plural snake_case. Never use `user`, `order` or `group`, which are reserved in PostgreSQL. Columns are derived from field names (`displayName` → `display_name`).
- Use a `protected` no-arg constructor for JPA, plus a public constructor (or static factory) taking the required fields. Getters and setters are written by hand; no Lombok.
- Enums use `@Enumerated(EnumType.STRING)` with a `length`. Times use `Instant`. Avoid database-specific column types (JSON, arrays).
- Every relation is `fetch = FetchType.LAZY` with an explicit `@JoinColumn(name = "..._id")`. Add an `@Index` on foreign keys that aren't already the first column of a unique constraint. Name constraints `uk_<table>_<cols>` and indexes `idx_<table>_<col>`.
- Invariants live in the entity (e.g. `Friendship.request` orders the pair, and `Task.setParticipants` checks min ≤ max). Validate column ranges with Jakarta annotations (`@Min`, `@DecimalMax`).
- Child collections are changed only through the parent (`TaskSession.addMember`); the getter returns an unmodifiable view.
- **Adding a column:** add the field to the entity, nullable or with a default so existing rows stay valid (later also a Flyway `V<n>__...sql`). Expose it by adding it to the response/request record, and update the matching type in `Valmax/src/services/api/api.types.ts`.
- **New task completion method:** add a `TaskType` value and a 1-to-1 settings table (`task_<type>_settings`). Never add per-type columns to `tasks`.
- Entities never leave the service layer. Controllers return DTO records.

## Auth and security

- Spring Security + `spring-boot-starter-security-oauth2-resource-server`, stateless. Access tokens are HS256 JWTs (`sub` = user id, `roles` claim, 15 min) signed with `app.auth.jwt-secret`, which must be set to a random 32+ byte value outside local dev. Refresh tokens are random, stored SHA-256-hashed in `refresh_tokens`, last 7 days, and **rotate** on every `/api/auth/refresh`. Reusing a revoked token revokes all of that user's sessions.
- Endpoints: `POST /api/auth/register | login | refresh | logout` are public, as are `/api/health` and `/h2-console`. Everything else needs `Authorization: Bearer <access token>`. Add new public paths in `common/security/SecurityConfig`.
- In controllers, get the caller with `@AuthenticationPrincipal Jwt jwt` and `CurrentUser.id(jwt)`. Never trust a user id sent in the request body or path for "me" operations.
- 401 and 403 are handled by `GlobalExceptionHandler` (`unauthorized`, `forbidden`). Login failures return `invalid_credentials`, the same for an unknown email and a wrong password.
- Passwords are BCrypt-hashed (`PasswordEncoder` bean). `DevDataSeeder` creates `demo@valmax.dev` / `password123` on an empty database when `app.dev-seed.enabled=true`; disable it anywhere but local dev.
- Tests: `AuthFlowTests` covers the whole flow. `@WebMvcTest` slices that don't test security use `@AutoConfigureMockMvc(addFilters = false)`.

## Uploaded files

- Files (profile photos for now) go through `common/storage/FileStorage`. `LocalFileStorage` writes to `app.storage.root` (`backend/uploads/`, git-ignored). To move to cloud storage, add another `FileStorage` implementation; nothing else changes.
- Never store file bytes in the database. An entity keeps the file's public path (`FileController.pathFor(key)` → `/api/files/avatars/<uuid>.jpg`), and the app resolves it against the API host.
- Validate uploads by their content with `ImageType.detect` (JPEG/PNG/WebP), never by file name or Content-Type. The size limit is `spring.servlet.multipart.max-file-size` (5 MB) and returns 413 `file_too_large`.
- `GET /api/files/**` is public and cached for a year: names are random and never reused, so replacing a file means saving a new key. Delete the old file after the database change commits (see `UserService.deleteAfterCommit`).
- Avatar endpoints: `PUT /api/users/me/avatar` (multipart, part `file`) and `DELETE /api/users/me/avatar`, both returning the updated `UserResponse`.

## Logging

- `common/logging/RequestLoggingFilter` logs one line per request in the `./mvnw spring-boot:run` terminal, in the same format as the app: `[REQUEST/ GET]: /api/users/me Status: 200 (12 ms)`. It runs before Spring Security, so 401/403 are logged too. 5xx lines are WARN. Query strings and bodies are never logged. Toggle it with `app.request-logging.enabled` (off in tests).
- Log with SLF4J (`LoggerFactory.getLogger(...)`). Never log passwords, tokens or full request bodies.
