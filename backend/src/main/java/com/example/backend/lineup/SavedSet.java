package com.example.backend.lineup;

import com.example.backend.common.persistence.BaseEntity;
import com.example.backend.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/** A set a user saved from the line-up ("Save set"). One row per user and artist. */
@Entity
@Table(
        name = "saved_sets",
        // user_id lookups use this constraint's index.
        uniqueConstraints = @UniqueConstraint(name = "uk_saved_sets_user_artist", columnNames = {"user_id", "artist_id"}))
public class SavedSet extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** The line-up artist's id, e.g. {@code night-service}. */
    @Column(nullable = false, length = 40)
    private String artistId;

    protected SavedSet() {
        // for JPA
    }

    public SavedSet(User user, String artistId) {
        this.user = user;
        this.artistId = artistId;
    }

    public User getUser() {
        return user;
    }

    public String getArtistId() {
        return artistId;
    }
}
