package com.example.backend.common.error;

import org.springframework.http.HttpStatus;

/** 409: the request clashes with current state (duplicate email, already done, ...). */
public class ConflictException extends ApiException {

    /** Generic {@code conflict} code. */
    public ConflictException(String message) {
        this("conflict", message);
    }

    /** A specific code the app can act on, e.g. {@code email_taken}. */
    public ConflictException(String code, String message) {
        super(HttpStatus.CONFLICT, code, message);
    }
}
