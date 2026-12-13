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
  - `user/User` (`users`, incl. `last_spin_at` for the daily wheel spin, `coins`, and nullable `organization_id`: a user is in at most one organization; check with `user.isMemberOf(org)`). `role` (`UserRole`: `USER`, `ORGANIZATION_MEMBER`, `ADMIN`) follows the organization: `setOrganization` makes it `ORGANIZATION_MEMBER` or back to `USER`, and `ADMIN` is kept (toggle with `setAdmin`). There's no plain `setRole`, so role and organization can't disagree. The role is in the JWT `roles` claim (`ROLE_ORGANIZATION_MEMBER` for `hasRole(...)`), and a change reaches the token at the next refresh.
  - `organization/Organization` (`organizations`: unique `name`, `description`). The groups running the festival; every task belongs to one, and its members will get their own role on its tasks (decided in services from `users.organization_id`, not stored on the task). No organization endpoints yet; `GET /api/users/me` (and the `user` in auth responses) includes `organization: { id, name }` or `null` (`organization/dto/OrganizationSummaryResponse.from`, null-safe; build `UserResponse` inside a transaction since the relation is lazy). The dev seed creates "Valmax Festival" with andrei.ionescu and ioana.pop as members.
  - `prize/WonPrize` (`won_prizes`, every voucher in My prizes: won on the wheel or bought in the shop)
  - `shop/Purchase` (`purchases`, shop items bought, one row per user and item)
  - `auth/RefreshToken` (`refresh_tokens`)
  - `friendship/Friendship` (`friendships`, one row per user pair)
  - `map/MapLocation` (`map_locations`: unique `pin_id`, name, category, `x`/`y` as 0..1 fractions of the map image). One row per pin of the app's map; see "Map locations" below.
  - `task/Task` (`tasks`, abstract parent; required `organization_id`, passed to every subclass constructor and never null; note Hibernate puts a `check (type in (...))` with the kinds known at creation on `tasks.type`, so a new `TaskType` needs that check dropped on existing databases: the dev seeder does it with `common/dev/TaskTypeCheckFix`) with one subclass per `TaskType`: `TreasureHuntTask`, `SnapshotChallengesTask`, `SkillTrialsTask`, `CrewTasksTask`, `UgcContentTask`, `QrCodeTask`, `ActivityTask`, `PopBattleTask`, `HearingCheckTask` (tables `<kind>_tasks`; see "QR tasks", "Activities", "Pop battles" and "Hearing checks" below), plus `task/TaskSession` (`task_sessions`), `task/TaskSessionMember` (`task_session_members`). Solo and group attempts are both sessions.

Entity rules:
- Extend `common/persistence/BaseEntity`, which gives a UUID `id`, `createdAt`/`updatedAt` (UTC `Instant`) and `version` (optimistic locking). Don't redeclare these fields.
- Table names are plural snake_case. Never use `user`, `order` or `group`, which are reserved in PostgreSQL. Columns are derived from field names (`displayName` → `display_name`).
- Use a `protected` no-arg constructor for JPA, plus a public constructor (or static factory) taking the required fields. Getters and setters are written by hand; no Lombok.
- Enums use `@Enumerated(EnumType.STRING)` with a `length`. Times use `Instant`. Avoid database-specific column types (JSON, arrays).
- Every relation is `fetch = FetchType.LAZY` with an explicit `@JoinColumn(name = "..._id")`. Add an `@Index` on foreign keys that aren't already the first column of a unique constraint. Name constraints `uk_<table>_<cols>` and indexes `idx_<table>_<col>`.
- Invariants live in the entity (e.g. `Friendship.request` orders the pair, and `Task.setParticipants` checks min ≤ max). Validate column ranges with Jakarta annotations (`@Min`, `@DecimalMax`).
- Child collections are changed only through the parent (`TaskSession.addMember`); the getter returns an unmodifiable view.
- **Adding a column:** add the field to the entity, nullable or with a default so existing rows stay valid (later also a Flyway `V<n>__...sql`). Expose it by adding it to the response/request record, and update the matching type in `Valmax/src/services/api/api.types.ts`.
- **Tasks are a class hierarchy** (`@Inheritance(JOINED)`). `Task` is abstract and holds the shared columns in `tasks`, whose `type` column records the kind. Each kind is a subclass with its own table and fields. **New kind:** add a `TaskType` value, then copy `TreasureHuntTask`: `@Entity`, `@Table(name = "<kind>_tasks")`, `@DiscriminatorValue("<Value>")` (the `TaskType` value, e.g. `Treasure Hunt`), a protected no-arg constructor, a public `(title, points, organization)` constructor, `getType()` returning the new value, and the kind's own fields. `TaskInheritanceTests` checks every subclass's `@DiscriminatorValue` against its `getType()`. Never add kind-specific columns to `Task`.
- To reach a subclass through a lazy relation (`session.getTask()`), use `Task.as(task, QrCodeTask.class)`: lazy tasks are Hibernate proxies of `Task`, and a plain cast or `instanceof` fails. Keep completion rules in services, not in the entities.
- Entities never leave the service layer. Controllers return DTO records.

## Auth and security

- Spring Security + `spring-boot-starter-security-oauth2-resource-server`, stateless. Access tokens are HS256 JWTs (`sub` = user id, `roles` claim, 15 min) signed with `app.auth.jwt-secret`, which must be set to a random 32+ byte value outside local dev. Refresh tokens are random, stored SHA-256-hashed in `refresh_tokens`, last 7 days, and **rotate** on every `/api/auth/refresh`. Reusing a revoked token revokes all of that user's sessions.
- Endpoints: `POST /api/auth/register | login | refresh | logout` are public, as are `/api/health` and `/h2-console`. Everything else needs `Authorization: Bearer <access token>`. Add new public paths in `common/security/SecurityConfig`.
- In controllers, get the caller with `@AuthenticationPrincipal Jwt jwt` and `CurrentUser.id(jwt)`. Never trust a user id sent in the request body or path for "me" operations.
- 401 and 403 are handled by `GlobalExceptionHandler` (`unauthorized`, `forbidden`). Login failures return `invalid_credentials`, the same for an unknown email and a wrong password.
- Passwords are BCrypt-hashed (`PasswordEncoder` bean). `DevDataSeeder` creates 10 players (`alex.rivera`, `maya.chen`, … `<username>@example.com`), `admin@example.com` and `staff@example.com` (both ADMIN), and 2 members per organization with the organization's own domain (`andrei.ionescu@valmaxfestival.com`, `ioana.pop@valmaxfestival.com`, `radu.marin@novafizz.com`, `bianca.stan@novafizz.com`; `SeedOrganization.domainOf`), all `password123`, when `app.dev-seed.enabled=true`. It adds any listed account that is missing, so new entries reach existing dev databases. Disable it anywhere but local dev.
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

## Friends and user search

- `friendship/FriendshipService` + `FriendController` (`/api/friends`): paged lists (`?page=0&size=10`, size 1-50, returning `common/web/PageResponse`) of friends (by name), `requests/incoming` and `requests/outgoing` (newest first), plus send, accept, decline, cancel, and unfriend (`DELETE /api/friends/{userId}`). One `Friendship` row per pair holds the history. Change its state only through `accept` / `decline` / `reopen`; there are no setters.
- Rules:
  - Sending to someone who already asked you makes you friends.
  - A declined pair can ask again (the same row is reopened).
  - Only the addressee can accept or decline (`not_recipient`), and only the sender can cancel (`not_requester`).
  - Answering a request that's no longer pending gives `not_pending`. A request is 404 to anyone not in it.
  - Other error codes: `cannot_befriend_self`, `already_friends`, `request_already_sent`.
- `GET /api/users/search?query=&limit=20` (1-50): username or display name contains the query, case-insensitive. `%` and `_` match literally, and username prefix matches come first. It excludes the caller and returns `{ user: UserSummaryResponse, relationship }`.
- Other users are always exposed as `UserSummaryResponse` (id, username, displayName, avatarUrl), never with their email. `UserResponse` (with email) is only for the signed-in user themselves.
- Unique-constraint or optimistic-lock failures (simultaneous changes) map to 409 `conflict` in `GlobalExceptionHandler`.
- `GET /api/friends/suggested?limit=10` (1-50, `FriendshipService.suggested`): random users you have no accepted, pending or blocked friendship with (declined ones can appear again). This is the place to add ranking later (mutual friends, etc.).
- List endpoints that can grow are paged with `PageResponse.of(page, mapper)`. Write a separate `countQuery` when the query uses `join fetch`.

## Squads

- `squad/Squad` (`squads`: name, unique `join_code`, `leader_id`) and `squad/SquadMember` (`squad_members`). The leader is also a member row. **One squad per user** is enforced by the unique `squad_members.user_id`; **max 6 members** (`Squad.MAX_MEMBERS`, leader included) is checked in `SquadService.join` while the squad row is locked (`SquadRepository.findByIdForUpdate`, `SELECT … FOR UPDATE`), so simultaneous joins can't exceed it. `SquadTests` covers the race.
- Change members only through `Squad.addMember` / `removeMember` / `setLeader`.
- Endpoints (`/api/squads`, "me" = the caller's squad): `POST` create (caller leads), `GET /me`, `POST /join { code }` (case and a `VALMAX-` prefix are ignored), `POST /me/leave`, `DELETE /me/members/{userId}` (leader only), `DELETE /me` (leader only). A leaving leader hands over to the longest-standing member; the last member leaving deletes the squad.
- Error codes: `not_in_squad` (404), `squad_not_found` (404), `already_in_squad` (409), `squad_full` (409), `not_leader` (403), `cannot_remove_self` (400).
- Join codes are 6 characters from an alphabet without 0/O or 1/I, random and unique.
- XP multiplier by squad size: `squad/SquadMultipliers.TIERS` (2→1.3 … 6→1.7), sent whole in `SquadResponse.multiplierTiers`. Change the numbers there only; `SquadMultipliersTests` checks they ascend and fit `MAX_MEMBERS`. `forMemberCount(n)` gives the applying one for backend use.
- The dev seed also puts `alex.rivera` (`DevDataSeeder.MAIN_PLAYER`) in "Valmax Squad" (code `DEMO42`) as leader with maya.chen, jordan.lee and luca.rossi, unless they're already in a squad, and gives `sam.okafor` a pending invite to it.
- Invites: `squad/SquadInvite` (`squad_invites`; unique per squad and invitee) exists only while pending, with no status column. Accepting or declining deletes it, joining any squad (create, join by code, accept) deletes all of that user's invites, and deleting a squad deletes its invites.
  - `GET /api/squads/me/invitable?query=&page=&size=20`: your accepted friends not in your squad (paged, by name, searchable), each with `canInvite` and a `reason` (`IN_SQUAD`, `ALREADY_INVITED`) when not.
  - `POST /api/squads/me/invites { userId }` (any member): errors `not_friends` (403), `user_in_squad`, `already_invited`, `squad_full` (409), `cannot_invite_self` (400).
  - Invitee: `GET /api/squads/invites` (newest first, no join code), `POST /api/squads/invites/{id}/accept` (locks the squad; `squad_full` keeps the invite), `POST /api/squads/invites/{id}/decline`. Error `invite_not_found` (404); it's 404 for anyone but the invitee too.
- LIKE search text goes through `common/persistence/LikePatterns` (`normalize`, `contains`, `startsWith`) with `escape '\'` in the query.

## Catalogs (wheel, shop, line-up, package spots)

- `common/seed/CatalogSeeder` (an `ApplicationRunner`, every environment, right after `MapLocationSync`, before the dev seed) fills `wheel_segments`, `shop_items`, `lineup_sets` and `drop_spots` from its lists, **only while each table is empty**, so edits made in the database are kept. To change the defaults on a dev database, edit the lists and delete the rows (or the database file).
- The services read them from the tables (`WheelSegmentRepository`, `ShopItemRepository`, `LineupSetRepository`, `DropSpotRepository`); each row's `code` stays the public id, so the API is unchanged.

## Prizes and vouchers

- The `prize` package owns My prizes, separate from whatever hands prizes out (wheel, shop, later tasks …). It never imports `wheel` or `shop`; they call it.
- `prize/PrizeService` + `PrizeController` (`/api/prizes`) + `VoucherController` (`/api/vouchers`):
  - `GET /api/prizes?page=0&size=20` (size 1-50) returns my prizes, newest first, as a `PageResponse<WonPrizeResponse>`.
  - `GET /api/prizes/{id}` returns one of my prizes (404 if it isn't mine). The app's voucher screen polls it to see when the voucher gets used.
  - `POST /api/vouchers/redeem` `{ code }` is for stand staff, `ADMIN` only (`SecurityConfig`). It marks the voucher used. The code is case-insensitive. Errors: 404 for an unknown code, 409 `voucher_used` or `voucher_expired`.
- **Giving someone a prize:** call `PrizeService.issueVoucher(source, user, itemId, label, icon, location, validDays)` inside your transaction. It saves a `WonPrize` with a new unique code like `VMX-K7P2-Q9MD` (shown as a QR in the app), valid until midnight `validDays` days later. Add a `PrizeSource` value for a new kind of source. Label, icon (`PrizeIcon`: `TICKET | GIFT | STAR | CLOVER`) and location are copied in, so a prize stays readable if its source changes.
- `WonPrizeResponse` is `{ id, source, segmentId, label, icon, voucherCode, location, wonAt, expiresAt, usedAt, status }`. `source` is `WHEEL | SHOP` (`PrizeSource`, column default `WHEEL` for older rows). `status` is `ACTIVE | USED | EXPIRED` (`VoucherStatus`), worked out from `usedAt` and `expiresAt` and never stored. A null `location` or `expiresAt` only happens on prizes won before those fields existed.
- Dev seed account `staff@example.com` (ADMIN) can redeem vouchers.

## Prize wheel

- `wheel/WheelService` + `WheelController` (`/api/wheel`), only the wheel itself:
  - `GET /api/wheel` returns `{ segments: [{ id, label, icon }], canSpin, nextSpinAt }`. Segments run clockwise from the top, and `icon` is a `PrizeIcon`.
  - `POST /api/wheel/spin` returns `{ segmentIndex, prize, wonPrize, nextSpinAt }` (`wonPrize` is a `WonPrizeResponse`).
- **One spin per day per user.** `User.lastSpinAt` (`users.last_spin_at`, nullable) records the last spin. A "day" is midnight to midnight in `Europe/Bucharest` (`FestivalClock.ZONE`), and `nextSpinAt` is the next midnight. A second spin that day gets 409 `already_spun_today`. Two spins at once fail on the user's `version` (409 `conflict`). We store a time instead of a `didSpin` boolean, so nothing has to reset it every night.
- The server picks the prize, weighted by each slice's `weight` (never sent to the app). The app only animates to `segmentIndex`.
- Every win goes to My prizes through `PrizeService.issueVoucher(WHEEL, …)` with the slice's `location` (the stand) and `validDays` (1 = until tonight). The CLOVER slice ("Better luck next time") saves nothing, and `wonPrize` comes back `null`.
- The slices (code, label, icon, weight, stand, `validDays`, position) are `wheel/WheelSegment` rows (`wheel_segments`, unique `code`), seeded by `common/seed/CatalogSeeder`. The stands are fictional test data.

## Shop and coins

- `User.coins` (`users.coins`, not null, column default 1000 = `User.STARTING_COINS`): every account starts with 1000 coins. Change it only through `User.spendCoins`, which refuses going below zero, and `User.addCoins` (positive amounts only).
- `shop/ShopService` + `ShopController` (`/api/shop`):
  - `GET /api/shop` returns `{ coins, items }`, the featured sponsor offer first. Each item is `{ id, name, category, location, price, icon, featured, purchased, voucherCode }`, where `category` is `FOOD | DRINKS | MERCH` and `icon` is `ShopIcon` (`FOOD | DRINK | SHIRT`). The catalog is only discounts and a free soda: 20% / 10% off merch, 15% / 10% off drinks, 20% / 10% off food, 15% off at the food trucks, free soda (no fast lanes, queue skips or photo frames).
  - `POST /api/shop/items/{id}/purchase` returns `{ coins, item }`. Errors: 404 for an unknown item, 409 `insufficient_coins` or `already_purchased`.
- Each item can be bought **once per user** (`shop/Purchase`, table `purchases`, unique `(user_id, item_id)`). A purchase saves the price paid and a voucher code. `voucherCode` is `null` until bought.
- **A purchase also lands in My prizes.** `ShopService` calls `PrizeService.issueVoucher(SHOP, …)`. This saves a `WonPrize` with source `SHOP` and the same code as the `Purchase`, valid until midnight 3 days later. Merch shows as a GIFT icon, the rest as a TICKET. So shop vouchers show a QR, expire and get redeemed by staff exactly like wheel prizes.
- The catalog is `shop/ShopItem` rows (`shop_items`, unique `code` = the item id the app and `Purchase.itemId` use), seeded by `CatalogSeeder`. The stands are fictional test data.
- Voucher codes come from `common/voucher/VoucherCodeGenerator` (`VMX-XXXX-XXXX`). Festival days and expiry come from `common/time/FestivalClock` (`Europe/Bucharest`).

## BeNibiru rewards

- `benibiru/BeNibiruService` + `BeNibiruController` (`/api/benibiru`):
  - `POST /rewards { type, cycleId, captureId }` → 201 `{ type, coinsAwarded, xpAwarded, coins, totalXp, level }`. `type` is `BeNibiruRewardType`: `CAPTURE` (50 coins, 100 XP) or `SHARE` (100 coins, 150 XP); the amounts live in the enum. The ids are 1-64 chars.
  - It pays through `User.addCoins` / `User.addXp` and saves a `BeNibiruReward` (`benibiru_rewards`, with the amounts paid).
- **One reward of each type per user and cycle:** unique `(user_id, cycle_id, reward_type)`.
  - A repeat gets 409 `reward_already_claimed`; two at once fail on the unique key or the user's version (409 `conflict`).
  - Cycle and capture ids come from the app, so this stops UI farming but not a modified client. Server-issued cycles would close that.
  - The photos stay on the device for now.

## Player progress, festival days and line-up

- **Festival days:** `common/time/FestivalClock` numbers them from `app.festival.first-day` (Day 1), for `app.festival.days` days (`FestivalProperties`, in `application.properties`). `festivalDay()` is empty before or after the festival.
- **Progress:** `User.xp` and `User.hypeLevel` (0-5), both with column default 0. **Give XP only through `leaderboard/XpService.award(player, amount, at)`**, never `User.addXp` directly: it also counts the XP for that day's leaderboard (see "Leaderboard"). `TaskRewards` and the dev seed use it. Hype changes through `User.setHypeLevel`.
  - `PlayerLevels` turns XP into a level (500 XP per level) and a wristband (`ROOKIE`, `MAINSTAGE` from level 5, `LEGEND` from level 15).
  - `GET /api/users/profile/{id}` (`PlayerProgressService.getProfile`, any signed-in user) → `UserProfileResponse { user: UserSummaryResponse, progress: PlayerProgressResponse, me }` for a player's profile page; never the email; 404 for an unknown id. My own recomputes my archetype; someone else's shows their stored `profileType`, so viewing never writes their row. Tests: `UserProfileTests`.
  - `GET /api/users/me/progress` (`PlayerProgressService`) returns `{ xp, level, levelStartXp, nextLevelXp, wristband, coins, hypeLevel, maxHype, festivalDay, festivalDays }` for Home's hero card.
  - The dev seed gives `alex.rivera` 2340 XP and hype 3 while they still have 0 XP.
- **Line-up:** `lineup/LineupService` + `LineupController` (`/api/lineup`).
  - `GET /api/lineup` returns `{ artists }` in time order. Each artist is `{ id, name, genre, stage, festivalDay, startsAt, endsAt, saved }`.
  - `PUT /api/lineup/{id}/save` saves a set and `DELETE /api/lineup/{id}/save` un-saves it. Both are idempotent and return the artist; an unknown artist is 404.
  - Saved sets are stored in `lineup/SavedSet` (`saved_sets`, unique `(user_id, artist_id)`).
  - The sets are `lineup/LineupSet` rows (`lineup_sets`, unique `code` = the artist id `SavedSet.artistId` stores: name, genre, stage, `festival_day`, `start_time`, `duration_minutes`), seeded by `CatalogSeeder`, with **fictional** artists (HACKSTAGE Art. 9). Times are given per festival day, and a start before 06:00 is that night.

## QR tasks

- `task/QrCodeTask` (`qr_code_tasks`, `TaskType.QR_CODE` = `"QR Code"`): a task done by scanning its QR code. It has a random 256-bit `qr_token` (unique, URL-safe), the only secret; never put the task id in a QR. `rotateQrToken()` makes old printouts stop working.
- The QR holds `valmax://tasks/qr/<qrToken>` (`QrTaskCodeResponse.LINK_PREFIX`), which opens the app's `TaskSuccessPage`. The in-app scanner reads the same link.
- `task/QrTaskService` + `TaskController` (`/api/tasks`):
  - `POST /api/tasks/qr/complete { token }` → `TaskCompletionResponse` `{ sessionId, taskId, title, points, multiplier, xpEarned, totalXp, level }`. Saves a one-member `TaskSession` and completes it through `TaskRewards`. Errors: 404 `qr_task_not_found`, 409 `task_unavailable` (inactive or outside `startsAt`/`endsAt`), 409 `already_completed` (once per player per task, checked with `TaskSessionRepository.existsByTaskAndMemberWithStatus`). Two scans at once fail on the user's `version` (409 `conflict`), so XP can't be paid twice.
  - Dev only: `GET /api/dev/tasks/qr/codes` (`DevQrCodeController`, exists only with `app.dev-seed.enabled=true`) → every QR task with `organizationName`, `qrToken` and `link`, for any signed-in user (the app's Developer menu). Never add a production endpoint that lists tokens: they complete the tasks.
- Any player can complete any QR task (once). Tasks only an organization's members can do will be a separate task kind, not a QR-task option.
- Solo only for now. A photo of a QR works from anywhere (accepted for the hackathon; options later: rotating codes shown by staff, or a location check).
- Dev seed (`DevDataSeeder.DEMO_QR_TASKS`) for "Valmax Festival": "Find the hidden Valmax sign" (150 points). Its link is logged on every start, and any signed-in tester sees the QR under Settings → Developer menu → Task QR codes.

## Completing tasks (shared)

- `task/TaskRewards.complete(session, player, now, validatedBy[, share])` is the one way to finish a task session (`share` pays part of the points, e.g. 0.1 for a pop-battle draw): it pays `round(points × squad multiplier)` XP (`SquadMultipliers`, 1.0 without a squad), records `xpAwarded`, `multiplierApplied` and `validatedBy` on the `TaskSession`, and returns `TaskCompletionResponse`. Call it inside your transaction. New task kinds use it too.
- When someone else completed it for the player (`validatedBy != null`, e.g. staff), it publishes `TaskCompletedEvent`; `TaskEventsRelay` sends it over the player's socket **after commit** (`@TransactionalEventListener(AFTER_COMMIT)`). Self-completed tasks (QR) send nothing: the player already has the response.
- `Task.isAvailableAt(now)`: active and inside `startsAt`/`endsAt`.
- Random codes for QRs and links: `common/security/SecureTokens.newUrlSafeToken()` (256 bits).

## Activities

- `task/ActivityTask` (`activity_tasks`, `TaskType.ACTIVITY` = `"Activity"`): done in person, confirmed by staff of the task's organization. Once per player per task.
- Flow: the player starts it, which creates or reuses an `IN_PROGRESS` `TaskSession` with a one-time `claimCode` valid **15 minutes** (`ActivityTaskService.CLAIM_LIFETIME`). Starting again replaces the code. The QR holds `valmax://tasks/activity/claim/<claimCode>`; never put task or user ids in it. Staff scan it, see a preview and confirm. That completes it through `TaskRewards` (squad multiplier included) and the player's app gets `TASK_COMPLETED`. The used code is cleared.
- `ActivityTaskService` + `ActivityTaskController` (`/api/tasks/activities`):
  - `GET` → activities available now.
  - `POST /{taskId}/start` → `{ sessionId, taskId, title, points, claimCode, link, expiresAt }`. Errors: 404 `task_not_found`, 409 `task_unavailable`, 409 `already_completed`.
  - `GET /sessions/{id}` → `{ sessionId, taskId, title, status, claimExpiresAt, result }`, only the player's own (404 otherwise). The app's fallback when it missed the socket event.
  - `GET /claims/{code}` (staff preview: `player`, `title`, `points`) and `POST /claims/{code}/confirm` → `{ player, result }`. Errors: 404 `claim_not_found` (unknown or used), 409 `claim_expired`, 403 `cannot_confirm_own_task`, 403 `not_task_staff` (not a member of the task's organization), 409 `task_unavailable`. Two confirms at once: 409 `conflict` on the session's version.
- Dev seed (`DEMO_ACTIVITIES`): "Dance battle at the Beach Stage" (200) and "Silent disco workshop" (120) for Valmax Festival; andrei.ionescu / ioana.pop confirm them.

## Quest board

- `quest/QuestService` + `QuestController`: `GET /api/quests` → `QuestBoardResponse { quests, completed, total, xpEarned, battles }`. Read-only over `TaskRepository.findByActiveTrue()` for the playable kinds (`QR_CODE`, `ACTIVITY`, `POP_BATTLE`, `HEARING_CHECK`) and my sessions (`TaskSessionRepository.findJoinedByMember`). Featured first, then in progress, available, locked, completed; most points first within each.
- Status per quest: `COMPLETED` (my completed session; never for pop battles, which repeat; hearing checks use their current cycle, see "Hearing checks"), `LOCKED` (`startsAt` in the future → `UPCOMING`, or no battles left today → `DAILY_LIMIT`), `IN_PROGRESS` (my activity waiting for staff, with `sessionId`), else `AVAILABLE`. Quests past `endsAt` that I never completed are left out.
- **Secret** tasks (`Task.secret`) are sent without `title`/`description` until I complete them, only a `hint` (the location's name). Never send them earlier.
- Shared `Task` columns for the board (defaults keep old rows valid): `featured`, `secret`, `difficulty` (`TaskDifficulty`: `EASY | MEDIUM | HARD`, nullable), `estimatedMinutes` (nullable). `Organization.sponsor` marks a brand: its tasks carry `sponsorName` ("Presented by …").
- Admins set these through the task CRUD (`AdminTaskService`, `POST`/`PATCH /api/tasks`): `featured`, `secret`, `difficulty`, `estimatedMinutes`, plus `sponsorName`, which puts the task under that sponsor organization (created as a sponsor if new; an existing non-sponsor organization is refused with 400). `TaskResponse` returns them (`sponsorName` only for sponsors). Tests: `AdminTaskQuestFieldsTests`.
- Secret tasks never reach players outside the quest board: `GET /api/tasks` leaves them out and `GET /api/tasks/{id}` is 404 for non-admins, and the activity / pop-battle lists skip them too.
- Quests happen at a map pin through `Task.location` → `MapLocation.pinId` (see "Map"); the board sends it as `pinId`, and a secret's `hint` is that location's name.
- Dev seed: `common/dev/DevQuestSeeder` (called at the end of `DevDataSeeder.run`) adds the sponsor "Nova Fizz", places its own QR quests on their pins (only when they have no place yet; `DevDataSeeder` places its own tasks), renames older demo tasks (`RENAMED`, run before seeding; a renamed task gets its new description and is placed again) and QR quests covering every card (limited-time windows that move forward on each start, an upcoming one at 23:00, a secret, a sponsored one), and sets the board details of all demo tasks. Tests: `QuestBoardTests`.

## Realtime socket

- `common/realtime/RealtimeConfig` registers `/ws` (plain WebSocket, JSON text frames, `spring-boot-starter-websocket`). The handshake is public in `SecurityConfig`. The first message must be `{"type":"auth","token":"<access token>"}`: the server answers `{"type":"ready"}`, or closes with 1008 if the token is bad. Tokens never go in the URL.
- `UserSocketHandler.sendToUser(userId, type, fields)` sends `{type, ...fields}` to all of that user's open sockets (every device). Sockets are kept in memory, which is fine for one instance; several instances would need a broker (Redis).
- Events: `{"type":"TASK_COMPLETED","result":TaskCompletionResponse}`, the pop-battle ones, and social ones (below). Send events only after commit, as `TaskEventsRelay` does.
- **Social events** (published as `UserSocketEvent` by the services, type constants on them; `SocialSocketTests`):
  - `FriendshipService`: `FRIEND_REQUEST { from }` to the person asked (new or re-opened request, not when it auto-accepts), `FRIEND_REMOVED { by }` to the removed friend.
  - `SquadService`: `SQUAD_INVITE { invite: SquadInviteResponse }` to the invitee, `SQUAD_KICKED { squadName, by }` to the removed member, `SQUAD_DELETED { squadName, by }` to every other member.
  - `from` / `by` are `UserSummaryResponse`. Only the affected user is told, never the one acting.
- Tests: `TaskSocketTests` runs a real server (`RANDOM_PORT`) with `StandardWebSocketClient`.
- To push to several users from any feature, publish `common/realtime/UserSocketEvent(userIds, type, fields)` inside the transaction. `RealtimeEventsRelay` sends it after commit. To push to every connected app, publish `BroadcastSocketEvent(type, fields)` instead (`UserSocketHandler.sendToEveryone`).

## Pop battles

- **Variants:** `task/PopBattleTask` (`pop_battle_tasks`, `TaskType.POP_BATTLE` = `"Pop Battle"`): `targetTaps` (5-1000), `durationSeconds` (5-120), `points`, plus the organization. `PopBattleTaskService` + `PopBattleTaskController` (`/api/tasks/pop-battles`):
  - `GET` lists available variants.
  - `POST` creates one: organization members only, for their own organization; 403 `not_in_organization` otherwise.
  - `PUT /{id}` edits it, `active:false` turns it off; 403 `not_task_staff` for another organization.
  - No admin UI yet. The dev seed has "Quick pop" (50 taps / 10 s / 100) and "Pop marathon" (150 / 30 s / 250).
- **Battles:** `battle/PopBattle` (`pop_battles`): host, opponent, status `WAITING → RUNNING → FINISHED` (or `CANCELLED`), times, both tap totals, when each reached the target, winner (null = draw), XP paid. It copies the variant's taps and seconds when hosted, so later edits don't change it.
- **Flow** (`PopBattleService` + `PopBattleController`, `/api/battles/pop`):
  - `POST {taskId}` hosts: checks the daily limit and returns a one-time join code valid 2 minutes. The QR holds `valmax://battles/pop/join/<code>`. Hosting again reuses the waiting battle with a fresh code, or cancels one of another variant.
  - `POST /join {code}` is the opponent's scan. Both users are locked in id order and checked. Then `startsAt = now + 3 s` (countdown), `endsAt = startsAt + duration`. A finish job is scheduled with Spring's `TaskScheduler` (`common/config/SchedulingConfig`), and both sockets get `BATTLE_STARTING`.
  - `POST /{id}/taps {count}` takes **running totals**, kept as the max. They're capped at the target and at 15 taps/s since the start (+1 s slack), and counted from `startsAt` to `endsAt` + 1.5 s grace (`PopBattleFinisher.GRACE`). The first report reaching the target ends the battle and that player wins. Otherwise both sockets get `BATTLE_PROGRESS`. Tap reports lock the battle row (`findByIdForUpdate`).
  - `GET /{id}` returns the battle and finishes it if due, which covers restarts. `DELETE /{id}` is the host cancelling while waiting. `GET /allowance` returns `{used, max, remaining}`.
- **Result** (`PopBattleFinisher`):
  - **Winner:** first to the target, else the most taps; equal counts are a draw.
  - **Rewards:** the winner gets the points × squad multiplier through `TaskRewards`; a draw gives both 10% (`DRAW_SHARE`); the loser gets nothing.
  - **Events:** `BATTLE_FINISHED` goes to both after commit.
- **Daily limit:** 3 battles per festival day (`MAX_BATTLES_PER_DAY`), as host or opponent, **counted when the battle starts** (`startsAt` within today). Hosting alone costs nothing.
- **Errors:** `daily_limit_reached`, `host_daily_limit_reached`, `already_in_battle`, `join_expired`, `cannot_join_own_battle`, `battle_not_found`, `battle_not_waiting`, `battle_not_running`, `task_unavailable`, `task_not_found`.
- **Time:** `FestivalClock` takes the `Clock` bean (`common/time/TimeConfig`). Tests swap in `MutableClock` (test sources) as a `@Primary Clock` to move time (see `PopBattleTests`).

## Map locations

- `map_locations` mirrors the pins of the app's map. `map/MapLocationSync` (an `ApplicationRunner`, runs first, in every environment) reads `src/main/resources/map/nibiru_pins.json` on each start and matches rows by `pinId`. It adds new pins, updates names, categories and positions, and deactivates pins that left the file (never deletes them, so tasks keep their place).
- **That JSON is a copy** of `Valmax/src/modules/valmax-map/assets/nibiru_pins.json`. When the map changes, copy the file over.
- `pinId` is the pin's `id` in that file (`A`, `B`, `E_kart`, `acces_N`, `P_U1`, …), the key the app's map uses. `MapLocationCategory` maps the file's Romanian categories (`LOCATII NIBIRU` → `VENUE`, `EXPERIENTE` → `EXPERIENCE`, `PARTENERI` → `PARTNER`, `FACILITATI` → `FACILITY`, `HARTA` → `LANDMARK`, …), with `OTHER` for unknown ones.
- `GET /api/map/locations` (`MapLocationController`) returns the active places by name: `{ pinId, name, category, x, y }`.
- **Placing a task:** `Task.location` (`tasks.location_id`, nullable). Requests take a `pinId` and resolve it with `MapLocationService.resolveForTask` (null or blank = no place; 400 `unknown_location` otherwise). Task responses carry `location: { pinId, name }` or `null` (`map/dto/TaskLocationResponse.of`, built inside a transaction because the relation is lazy). It is on `ActivityTaskResponse` and `QrTaskCodeResponse` so far. Pop battles have **no place**: they're played between two players anywhere, so their variants never get a location.
- No endpoint takes a `pinId` yet (task creation for QR/activities has no API); the dev seed places its demo tasks: hidden sign QR → `B`, dance battle → `R`, silent disco → `T`. It also fills the place on older dev databases when it's empty.

## Leaderboard

- **Data:** the festival board is `users.xp` itself. The daily board is `leaderboard/DailyXp` (`daily_xp`: one row per player per festival day, unique `(user_id, festival_day)`; `day` is reserved in H2, so the column is `festival_day`). Days run midnight to midnight `Europe/Bucharest` (`FestivalClock.ZONE`).
- **Kept up to date on every XP change:** `XpService.award` raises `users.xp` and adds to (or creates) that day's `DailyXp` in the same transaction. Nothing recomputes later, and there is no cache: reads are two indexed queries.
- `LeaderboardService` + `LeaderboardController`: `GET /api/leaderboard?period=DAILY|FESTIVAL&limit=50` (1-100, default `FESTIVAL`) → `{ period, day, entries: [{ rank, user: UserSummaryResponse, xp, isMe }], me: { rank, xp } }`.
  - Only players with XP on that board are listed, most first (ties by name).
  - Equal XP share a rank (1, 2, 2, 4). `me.rank` = 1 + players with more XP, `null` while I have none. `day` is `null` for `FESTIVAL`.
  - A bad `period` returns 400.
- Dev seed (`DevDataSeeder.LEADERBOARD_XP`): sample players get XP once (only while at 0), counted for the day it's seeded. Tests: `LeaderboardTests`.

## Map: pin XP and tasks on pins

- **Pin XP** (walking up to places) and **task XP** are separate. Pin XP is still real XP: `MapService.unlock` pays it through `XpService`, so it counts on the leaderboard. Task XP comes only from the tasks' own flows.
- `map/MapUnlock` (`map_unlocks`: user, location, `xp_awarded`, `unlocked_at`; unique `(user_id, location_id)`): a place a player walked up to, once.
  - Each place's XP is `MapLocation.unlockXp` (`unlock_xp`, column default 0), set by `MapLocationSync` like the map module's `UNLOCK_XP`: entrances (`acces_*`) 0, landmarks (`tier: primary`) 250, other spots 75.
  - The entrance `acces_N` (`MapService.ENTRANCE_PIN_ID`) counts as unlocked for everyone and pays nothing.
- `MapService` + `MapController` (`/api/map`):
  - `GET /state` → `{ unlockedPinIds, pinXp, tasks: [MapTaskResponse] }`.
  - `POST /unlock/{pinId} { method: GEOFENCE|DEMO }` → `{ pinId, unlockedPinIds, xpAwarded, pinXp }`. It pays only the first time and locks the user row, so two unlocks can't both pay. 404 `pin_not_found`.
  - **The method is trusted:** the app checks the distance, and the server doesn't recheck it (hackathon).
  - Dev only: `DELETE /api/dev/map/unlocks` (`DevMapController`) forgets my unlocks for the app's Reset Fog. XP already earned stays.
- **Tasks on pins:** `TaskRepository.findActiveOnMap()` returns active QR tasks and activities with an active place (other kinds aren't placed; pop battles never have a place), filtered by `isAvailableAt`. My status comes from one query (`TaskSessionRepository.findStatusesForMember`): `COMPLETED` > `IN_PROGRESS` (open or in-progress session) > `AVAILABLE`. `MapTaskResponse.kind` is its own enum (`QR_CODE`, `ACTIVITY`), because `TaskType` serializes as its display value.
- Dev seed: `DEMO_QR_TASKS` and `DEMO_ACTIVITIES` place real tasks on pins (A, B, E, F, G, H, I, J, P, Q, R, T, epava). Tests: `MapStateTests`.

## Map: hidden packages

- `map/MapDrop` (`map_drops`): a hidden package, **one shared set for every player**. It stores the spot (`spot_key`, `area_name`, `x_percent`/`y_percent` in 0..100 as the module uses), `reward_xp`, `multiplier`, `reason` (`SEED`, `BOTTLENECK`, `ORGANIZER`), `near_pin_id`, `expires_at` (null = never), `collected_by_id` and `collected_at`.
  - Status is never stored: `statusAt(now)` → `COLLECTED` (has a collector), `EXPIRED` or `ACTIVE`.
  - Collecting pays `payout() = rewardXp × multiplier`. No perks: `perk` is always `null`.
- Spots: `map/DropSpot` rows (`drop_spots`, 6 spots seeded by `CatalogSeeder`: anchor pin + offset in %, fallback position, `seed` for the 3 placed at the start). The map module's `data/dropSpots.ts` has the same list for its offline demo; keep them in sync.
- `MapDropService`:
  - `visibleTo(me)`: every package still out there, plus the ones I collected (they clear my fog). It's in `GET /api/map/state` as `drops`, with `packageXp`.
  - `POST /api/map/drops/{id}/claim { method }` → `{ drop, xpAwarded, packageXp }`. First come, first served: the package row is locked (`findByIdForUpdate`) and XP is paid through `XpService`. Errors: 404 `drop_not_found`, 409 `drop_taken`, 409 `drop_expired`. Claiming my own again pays 0.
  - `POST /api/map/drops { reason?, sourcePinId? }` (201) is for organizers: 403 `not_in_organization`. It picks the free spot furthest from `sourcePinId`; 409 `no_free_spot` when all spots have a package. Crowd-control pays 200 × 2 and expires after 20 minutes. Dev only: `POST /api/dev/map/drops` lets any tester do the same (the app's demo drawer).
  - Events: `DROP_SPAWNED { drop }` and `DROP_COLLECTED { dropId }` go to everyone, after commit (`BroadcastSocketEvent`).
- The dev seed calls `placeSeedDrops()`: the 3 seed packages (300 XP, never expire), once each ever. Tests: `MapDropTests`.

## Hearing checks

- `task/HearingCheckTask` (`hearing_check_tasks`, `TaskType.HEARING_CHECK` = `"Hearing Check"`, no own columns): a "digits in noise" listening test the app runs, taken twice per **cycle**. The flow is in `hearing/`.
- **Schedule** (`hearing/HearingSchedule`, festival time `Europe/Bucharest`, the same for every check): a cycle runs 12:00 → 12:00 the next day and is named by the day it starts (`cycleDay`).
  - "Before" test: that day 12:00-18:00. Closed 18:00-06:00 (the shows).
  - "After" test: the next morning 06:00-12:00, and at least 3 h after the "before" one (`COOLDOWN`).
  - No "before" test that afternoon → no "after" test that cycle. Once per cycle; at 12:00 it can be played again.
- **Results:** `hearing/HearingResult` (`hearing_results`): user, task, `phase` (`BEFORE`/`AFTER`), `score` (speech reception threshold in dB SNR, -30..20, lower is better), `headphones`, `hearing_day` (the cycle's day; `day` is reserved in H2), `recorded_at`, and `session_id` (the completed session, "after" only). Unique `(user_id, task_id, hearing_day, phase)`.
- **XP:** "before" pays `HearingCheckService.BASELINE_XP` (50) through `XpService`; "after" saves a `TaskSession` and completes it through `TaskRewards` (task points × squad multiplier). XP never depends on the score. Each test locks the user row.
- `HearingCheckService` + `HearingCheckController` (`/api/tasks/hearing`):
  - `GET /{taskId}` → `HearingCheckResponse { taskId, title, description, points, baselineXp, day, timeLimits, step (NOT_STARTED|BEFORE_DONE|COMPLETED), available (BEFORE|AFTER|null), waitReason (WAIT_FOR_AFTER|COOLDOWN|MISSED_BEFORE|DONE_TODAY|null), nextOpensAt, before, after ({ score, headphones, recordedAt }), completion }`.
  - `POST /{taskId}/before` and `/after` with `{ score, headphones }` → the same. Errors: 404 `task_not_found`; 409 `task_unavailable`, `already_completed`, `before_done`, `before_missing`, `cooldown`, `outside_window`; 400 for a score out of range.
- **Quest board:** a hearing check's status is its current cycle's (`QuestService.hearingQuest`): done → `COMPLETED`, "before" done → `IN_PROGRESS`, "before" missed → `LOCKED` (`UPCOMING`, with `startsAt` = when the next cycle opens), else `AVAILABLE`. It doesn't count towards "n of m done", since it repeats.
- **Dev only** (`DevHearingController`, `app.dev-seed.enabled=true`): `GET`/`POST /api/dev/tasks/hearing/{taskId}[/before|/after]` skip the windows and the cooldown (still before → after, once per cycle; `timeLimits: false`), and `DELETE /api/dev/tasks/hearing/{taskId}/me` forgets my tests of this cycle (XP stays).
- Dev seed: `common/dev/DevHearingSeeder` creates "Hearing check: before and after the shows" (150 points). Tests: `HearingCheckTests` (with `MutableClock.set`).
