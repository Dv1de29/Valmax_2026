package com.example.backend.common.error;

import org.springframework.http.HttpStatus;

/**
 * Base for errors the client should see. Throw a subclass from services; the
 * {@link GlobalExceptionHandler} turns it into an {@link ErrorResponse} with this status.
 * The message is sent to the client, so keep it user-safe.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
