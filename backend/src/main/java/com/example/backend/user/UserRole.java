package com.example.backend.user;

/**
 * What a user may do. Stored as text, so adding a role needs no data migration.
 * Sent in the access token's {@code roles} claim, so Spring sees it as {@code ROLE_<name>}.
 */
public enum UserRole {
    /** A festival-goer. */
    USER,
    /**
     * Works for an {@link com.example.backend.organization.Organization}. Set and cleared
     * automatically with {@link User#setOrganization}; never set it by hand.
     */
    ORGANIZATION_MEMBER,
    /** Festival staff: will manage map locations and tasks. Kept when joining or leaving an organization. */
    ADMIN
}
