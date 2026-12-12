package com.example.backend.common.error;

import java.util.Map;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * The JSON body of every failed request: {@code { "error": "not_found", "message": "User 7 not found" }}.
 * Mirrored by {@code ApiErrorBody} in {@code Valmax/src/services/api/api.types.ts}.
 *
 * @param error   machine-readable code in snake_case; the app can switch on it
 * @param message human-readable text the app may show to the user
 * @param fields  per-field validation messages, only present for {@code validation_failed}
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ErrorResponse(String error, String message, Map<String, String> fields) {

    public ErrorResponse(String error, String message) {
        this(error, message, null);
    }
}
