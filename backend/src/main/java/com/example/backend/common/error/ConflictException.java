package com.example.backend.common.error;

import org.springframework.http.HttpStatus;

/** 409 {@code conflict}: the request clashes with current state (duplicate email, already done, ...). */
public class ConflictException extends ApiException {

    public ConflictException(String message) {
        super(HttpStatus.CONFLICT, "conflict", message);
    }
}
