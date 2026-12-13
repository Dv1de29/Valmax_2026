package com.example.backend.common.dev;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import com.example.backend.organization.OrganizationRepository;
import com.example.backend.task.HearingCheckTask;
import com.example.backend.task.HearingCheckTaskRepository;
import com.example.backend.task.TaskDifficulty;

/** Dev seed: the daily hearing check. Called from {@link DevDataSeeder#run}, after the organization exists. */
@Component
@ConditionalOnProperty(name = "app.dev-seed.enabled", havingValue = "true")
class DevHearingSeeder {

    static final String TITLE = "Hearing check: before and after the shows";
    private static final String DESCRIPTION = "A 2-minute listening game, played twice: in the afternoon "
            + "(12:00 to 18:00) and the next morning (06:00 to 12:00). You'll hear three spoken digits hidden in "
            + "a hissing noise and type what you heard. Comparing the two shows how much a loud night dulls "
            + "your hearing for a while. You can do it once a day.";
    private static final int POINTS = 150;

    private static final Logger log = LoggerFactory.getLogger(DevHearingSeeder.class);

    private final HearingCheckTaskRepository checks;
    private final OrganizationRepository organizations;
    private final JdbcTemplate jdbc;

    DevHearingSeeder(HearingCheckTaskRepository checks, OrganizationRepository organizations, JdbcTemplate jdbc) {
        this.checks = checks;
        this.organizations = organizations;
        this.jdbc = jdbc;
    }

    void seed(String organizationName) {
        dropOldShowEndColumn();
        if (checks.findByTitle(TITLE).isPresent()) {
            return;
        }
        organizations.findByName(organizationName).ifPresent(organization -> {
            HearingCheckTask check = new HearingCheckTask(TITLE, POINTS, organization);
            check.setDescription(DESCRIPTION);
            check.setDifficulty(TaskDifficulty.EASY);
            check.setEstimatedMinutes(3);
            checks.save(check);
            log.info("Dev seed: created hearing check '{}'", TITLE);
        });
    }

    /**
     * The first version stored when the show ends ({@code after_opens_at}, NOT NULL); the schedule is fixed now
     * ({@code HearingSchedule}). {@code ddl-auto=update} never drops columns, so a dev database from then
     * would refuse new checks. Remove once Flyway migrations manage the schema.
     */
    private void dropOldShowEndColumn() {
        jdbc.execute("alter table hearing_check_tasks drop column if exists after_opens_at");
    }
}
