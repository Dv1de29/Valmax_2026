/**
 * Request/response shapes exactly as the Spring Boot API sends them (camelCase fields,
 * mirroring the backend's DTO records). Convert to the app's own types in the service
 * file or the caller, not in components.
 */

/**
 * Error body the backend returns for failed requests (`ErrorResponse` in backend `common/error`).
 * `error` codes: `not_found`, `conflict`, `bad_request`, `validation_failed`, `malformed_json`,
 * `method_not_allowed`, `internal_error`, ... (Spring errors use the status name in snake_case).
 */
export interface ApiErrorBody {
  error: string;
  message: string;
  /** Per-field messages, only for `validation_failed` (e.g. `{ email: 'must be a well-formed email address' }`). */
  fields?: Record<string, string>;
}

/** `GET /api/health` */
export interface HealthApiResponse {
  status: 'ok';
}
