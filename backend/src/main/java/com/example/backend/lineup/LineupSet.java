package com.example.backend.lineup;

import java.time.LocalTime;

import com.example.backend.common.persistence.BaseEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.Min;

/**
 * One set of the festival line-up ({@code lineup_sets}), seeded by {@code common/seed/CatalogSeeder}.
 * {@code code} is the artist id the app uses and {@link SavedSet#getArtistId()} stores. Artist names are
 * fictional test data: real names need the organizer's permission (HACKSTAGE rules, Art. 9).
 */
@Entity
@Table(name = "lineup_sets", uniqueConstraints = @UniqueConstraint(name = "uk_lineup_sets_code", columnNames = "code"))
public class LineupSet extends BaseEntity {

    @Column(nullable = false, length = 40)
    private String code;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(nullable = false, length = 60)
    private String genre;

    @Column(nullable = false, length = 60)
    private String stage;

    /** The festival day (1-based) it belongs to; a start before 06:00 is that night, after midnight. */
    @Min(1)
    @Column(nullable = false)
    private int festivalDay;

    @Column(nullable = false)
    private LocalTime startTime;

    @Min(1)
    @Column(nullable = false)
    private int durationMinutes;

    protected LineupSet() {
        // for JPA
    }

    public LineupSet(String code, String name, String genre, String stage, int festivalDay, LocalTime startTime,
            int durationMinutes) {
        this.code = code;
        this.name = name;
        this.genre = genre;
        this.stage = stage;
        this.festivalDay = festivalDay;
        this.startTime = startTime;
        this.durationMinutes = durationMinutes;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public String getGenre() {
        return genre;
    }

    public String getStage() {
        return stage;
    }

    public int getFestivalDay() {
        return festivalDay;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public int getDurationMinutes() {
        return durationMinutes;
    }
}
