package com.example.backend.user;

/** What a user may do. Stored as text, so adding a role needs no data migration. */
public enum UserRole {
    USER,
    /** Festival staff: will manage map locations and tasks. */
    ADMIN
}
