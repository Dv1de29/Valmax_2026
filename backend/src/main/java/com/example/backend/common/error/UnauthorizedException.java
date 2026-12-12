package com.example.backend.common.error;

import org.springframework.http.HttpStatus;

/** 401: missing or wrong credentials, or an unusable refresh token. */
public class UnauthorizedException extends ApiException {

    public UnauthorizedException(String code, String message) {
        super(HttpStatus.UNAUTHORIZED, code, message);
    }
}
