package com.example.backend.organization.dto;

import java.util.UUID;

import com.example.backend.organization.Organization;

/**
 * An organization as other responses embed it. Mirrored by {@code OrganizationSummaryApiResponse}
 * in {@code Valmax/src/services/api/api.types.ts}.
 */
public record OrganizationSummaryResponse(UUID id, String name) {

    /** {@code null} in, {@code null} out, for optional links like {@code User.organization}. */
    public static OrganizationSummaryResponse from(Organization organization) {
        return organization == null ? null : new OrganizationSummaryResponse(organization.getId(), organization.getName());
    }
}
