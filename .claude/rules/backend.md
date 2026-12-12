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
