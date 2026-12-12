package com.example.backend.common.time;

import java.time.LocalDate;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * {@code app.festival.*}: when the festival runs.
 *
 * @param firstDay the first festival day (day 1), in festival time
 * @param days     how many days it lasts
 */
@ConfigurationProperties(prefix = "app.festival")
public record FestivalProperties(@DefaultValue("2026-12-11") LocalDate firstDay, @DefaultValue("3") int days) {
}
