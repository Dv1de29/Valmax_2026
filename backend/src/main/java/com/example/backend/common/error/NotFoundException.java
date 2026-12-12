package com.example.backend.common.error;

import org.springframework.http.HttpStatus;

/** 404 {@code not_found}, e.g. {@code throw new NotFoundException("User", id)}. */
public class NotFoundException extends ApiException {

    public NotFoundException(String message) {
        super(HttpStatus.NOT_FOUND, "not_found", message);
    }

    public NotFoundException(String resource, Object id) {
        this(resource + " " + id + " not found");
    }
}
