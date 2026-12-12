package com.example.backend.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Enter your email.")
        @Email(message = "Enter a valid email.")
        @Size(max = 254)
        String email,

        @NotBlank(message = "Choose a username.")
        @Pattern(regexp = "^[A-Za-z0-9._]{3,30}$",
                message = "Use 3-30 letters, digits, dots or underscores.")
        String username,

        /** BCrypt only uses the first 72 bytes, hence the max. */
        @NotBlank(message = "Choose a password.")
        @Size(min = 8, max = 72, message = "Use 8-72 characters.")
        String password,

        @NotBlank(message = "Enter your name.")
        @Size(max = 60)
        String displayName) {
}
