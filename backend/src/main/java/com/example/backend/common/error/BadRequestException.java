package com.example.backend.common.error;

import org.springframework.http.HttpStatus;

/**
 * 400 {@code bad_request}: input that passed bean validation but breaks a business rule.
 * Plain field checks belong in Jakarta Validation annotations on the request record instead.
 */
public class BadRequestException extends ApiException {

    public BadRequestException(String message) {
        super(HttpStatus.BAD_REQUEST, "bad_request", message);
    }
}
