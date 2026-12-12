package com.example.backend.common.error;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import jakarta.validation.ConstraintViolationException;

/**
 * Turns every exception into an {@link ErrorResponse}, so the app always gets
 * {@code { error, message }} JSON.
 *
 * Extending {@link ResponseEntityExceptionHandler} covers Spring MVC's own errors
 * (unknown URL, wrong method, missing parameter, unsupported media type, ...):
 * they all pass through {@link #handleExceptionInternal}, which rewrites the body.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private static final String VALIDATION_FAILED = "validation_failed";

    /** Errors thrown on purpose by services ({@link NotFoundException}, {@link ConflictException}, ...). */
    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ErrorResponse> handleApiException(ApiException ex) {
        return ResponseEntity.status(ex.getStatus()).body(new ErrorResponse(ex.getCode(), ex.getMessage()));
    }

    /** {@code @Validated} beans outside controllers (e.g. a service method parameter). */
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErrorResponse> handleConstraintViolation(ConstraintViolationException ex) {
        Map<String, String> fields = new LinkedHashMap<>();
        ex.getConstraintViolations().forEach(violation ->
                fields.putIfAbsent(lastPathSegment(violation.getPropertyPath().toString()), violation.getMessage()));
        return validationFailed(fields);
    }

    /**
     * A unique constraint or optimistic-lock check failed: two requests changed the same data
     * at once (e.g. two users befriending each other at the same instant). Retrying works.
     */
    @ExceptionHandler({DataIntegrityViolationException.class, OptimisticLockingFailureException.class})
    public ResponseEntity<ErrorResponse> handleConcurrentChange(Exception ex) {
        log.warn("Concurrent change rejected: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ErrorResponse("conflict", "Something changed at the same time. Please try again."));
    }

    /** Missing, expired or invalid access token (forwarded from the security filter chain). */
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ErrorResponse> handleAuthentication(AuthenticationException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorResponse("unauthorized", "Please log in to continue."));
    }

    /** Signed in, but not allowed (e.g. a USER calling an ADMIN endpoint). */
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDenied(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(new ErrorResponse("forbidden", "You don't have permission to do that."));
    }

    /** Anything unexpected: log it in full, tell the client nothing internal. */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception ex) {
        log.error("Unhandled exception", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ErrorResponse("internal_error", "Something went wrong. Please try again."));
    }

    /** {@code @Valid @RequestBody} failed. */
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> fields = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(error ->
                fields.putIfAbsent(error.getField(), messageOrDefault(error.getDefaultMessage())));
        ex.getBindingResult().getGlobalErrors().forEach(error ->
                fields.putIfAbsent(error.getObjectName(), messageOrDefault(error.getDefaultMessage())));
        return toObject(validationFailed(fields));
    }

    /** Constraint annotations on controller method parameters ({@code @PathVariable @Min(1) long id}, ...). */
    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(
            HandlerMethodValidationException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> fields = new LinkedHashMap<>();
        ex.getParameterValidationResults().forEach(result -> {
            String name = result.getMethodParameter().getParameterName();
            result.getResolvableErrors().forEach(error ->
                    fields.putIfAbsent(name != null ? name : "parameter", messageOrDefault(error.getDefaultMessage())));
        });
        return toObject(validationFailed(fields));
    }

    /** Body missing, not JSON, or a value of the wrong type. */
    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(
            HttpMessageNotReadableException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return ResponseEntity.badRequest()
                .body(new ErrorResponse("malformed_json", "Request body is missing or is not valid JSON."));
    }

    /** Upload over {@code spring.servlet.multipart.max-file-size}. */
    @Override
    protected ResponseEntity<Object> handleMaxUploadSizeExceededException(
            MaxUploadSizeExceededException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE)
                .body(new ErrorResponse("file_too_large", "The file is too large. The limit is 5 MB."));
    }

    /**
     * Every other Spring MVC error ends up here. Replace Spring's ProblemDetail body with ours;
     * the code comes from the status ({@code 404 -> not_found}, {@code 405 -> method_not_allowed}).
     */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex, Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        HttpStatus status = HttpStatus.resolve(statusCode.value());
        String code = status != null ? status.name().toLowerCase(Locale.ROOT) : "http_" + statusCode.value();
        String message = status != null ? status.getReasonPhrase() : "Request failed";
        if (statusCode.is5xxServerError()) {
            log.error("Spring MVC error {}", statusCode.value(), ex);
        }
        return ResponseEntity.status(statusCode).headers(headers).body(new ErrorResponse(code, message));
    }

    private static ResponseEntity<ErrorResponse> validationFailed(Map<String, String> fields) {
        String message = fields.isEmpty()
                ? "Some fields are invalid."
                : fields.entrySet().iterator().next().getValue();
        return ResponseEntity.badRequest().body(new ErrorResponse(VALIDATION_FAILED, message, fields));
    }

    private static String messageOrDefault(String message) {
        return message != null ? message : "is invalid";
    }

    /** {@code createUser.request.email} -> {@code email}. */
    private static String lastPathSegment(String path) {
        int dot = path.lastIndexOf('.');
        return dot >= 0 ? path.substring(dot + 1) : path;
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    private static ResponseEntity<Object> toObject(ResponseEntity<ErrorResponse> response) {
        return (ResponseEntity) response;
    }
}
