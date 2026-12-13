package com.example.backend.organization;

import com.example.backend.common.persistence.BaseEntity;

import org.hibernate.annotations.ColumnDefault;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * A group running things at the festival (the organizers, a sponsor, a food court, …).
 * Every {@link com.example.backend.task.Task} belongs to one; a {@link com.example.backend.user.User}
 * can be part of at most one ({@code users.organization_id}).
 *
 * <p>What members may do with their organization's tasks (create, validate, …) is decided in
 * services from that link, not stored here.
 */
@Entity
@Table(name = "organizations")
public class Organization extends BaseEntity {

    public static final int MAX_NAME_LENGTH = 80;

    @NotBlank
    @Size(max = MAX_NAME_LENGTH)
    @Column(nullable = false, unique = true, length = MAX_NAME_LENGTH)
    private String name;

    @Size(max = 500)
    @Column(length = 500)
    private String description;

    /** A brand presenting some tasks (shown as "Presented by …"), rather than the festival's own crew. */
    @ColumnDefault("false")
    @Column(nullable = false)
    private boolean sponsor;

    protected Organization() {
        // for JPA
    }

    public Organization(String name) {
        setName(name);
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name.trim();
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public boolean isSponsor() {
        return sponsor;
    }

    public void setSponsor(boolean sponsor) {
        this.sponsor = sponsor;
    }
}
