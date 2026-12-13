package com.example.backend.common.dev;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.example.backend.common.time.FestivalClock;
import com.example.backend.map.MapLocationRepository;
import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.task.ActivityTaskRepository;
import com.example.backend.task.PopBattleTaskRepository;
import com.example.backend.task.QrCodeTask;
import com.example.backend.task.QrCodeTaskRepository;
import com.example.backend.task.Task;
import com.example.backend.task.TaskDifficulty;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Fills the quest board for local dev (called by {@link DevDataSeeder} after its tasks exist): extra QR
 * quests covering every kind of card (limited-time, upcoming, secret, sponsored) and the board details
 * (featured, secret, difficulty, minutes) of all demo tasks, and its own quests placed on their map pins
 * (locations come from {@code MapLocationSync}). Re-applied on every start, and time windows that ran out are
 * moved forward, so the board always has something live. Quest and sponsor names are fictional.
 */
@Component
class DevQuestSeeder {

    private static final Logger log = LoggerFactory.getLogger(DevQuestSeeder.class);

    /** Created with its members by {@link DevDataSeeder}; made here too if missing, so its quests always have an owner. */
    static final String SPONSOR_NAME = DevDataSeeder.SPONSOR_NAME;
    private static final String SPONSOR_DESCRIPTION = "Sparkling drinks brand presenting tasting quests.";

    /** How a demo quest's time window is set. */
    enum Window { ALWAYS, ENDS_IN_3_HOURS, ENDS_IN_45_MINUTES, TONIGHT_AT_23 }

    /**
     * {@code pinId} is the map pin it happens at, set when the quest has no place yet; {@code null} leaves its
     * place alone (tasks {@link DevDataSeeder} places, pop battles). {@code description}, when set, replaces the
     * stored one (for quests that moved to a pin).
     */
    record QuestDetails(String title, TaskDifficulty difficulty, int minutes, boolean featured, boolean secret,
            Window window, String pinId, String description) {

        QuestDetails(String title, TaskDifficulty difficulty, int minutes, boolean featured, boolean secret,
                Window window, String pinId) {
            this(title, difficulty, minutes, featured, secret, window, pinId, null);
        }
    }

    private static final String CONFETTI_DESCRIPTION =
            "Be at the Nibiru Arena when the confetti cannons fire and scan the code on the barrier.";

    /**
     * Demo tasks renamed since older dev databases were seeded (old title → new), so they aren't duplicated. A
     * renamed task also gets the new description and loses its old place, so the seeder puts it on its new pin.
     */
    static final Map<String, String> RENAMED = Map.of(
            "Dance battle at the Beach Stage", DevDataSeeder.DANCE_BATTLE_TITLE,
            "Dance battle at the Nibiru Arena", DevDataSeeder.DANCE_BATTLE_TITLE);

    /** New descriptions of the renamed tasks, by new title. */
    private static final Map<String, String> RENAMED_DESCRIPTIONS = Map.of(
            DevDataSeeder.DANCE_BATTLE_TITLE, DevDataSeeder.DANCE_BATTLE_DESCRIPTION);

    /** A QR quest to create if missing; {@code sponsored} ones belong to {@link #SPONSOR_NAME}. */
    record NewQrQuest(String title, int points, String description, boolean sponsored) {
    }

    static final List<NewQrQuest> NEW_QR_QUESTS = List.of(
            new NewQrQuest("Golden hour at the Ferris wheel", 180,
                    "Ride the Ferris wheel at sunset and scan the code inside your gondola.", false),
            new NewQrQuest("Confetti cannon countdown", 120,
                    CONFETTI_DESCRIPTION, false),
            new NewQrQuest("Midnight stargazing", 200,
                    "Join the telescopes at the Museum of Planets and scan the code on the dome.", false),
            new NewQrQuest("The glowing mushroom", 250,
                    "A glowing mushroom hides off the main paths. Find it and scan the code at its base.", false),
            new NewQrQuest("Nova Fizz tasting cart", 150,
                    "Find the Nova Fizz cart, try a flavour and scan the code on the counter.", true));

    static final List<QuestDetails> DETAILS = List.of(
            new QuestDetails(DevDataSeeder.DANCE_BATTLE_TITLE, TaskDifficulty.HARD, 20, true, false, Window.ALWAYS, null),
            new QuestDetails("Silent disco workshop", TaskDifficulty.MEDIUM, 20, false, false, Window.ALWAYS, null),
            new QuestDetails("Find the hidden Valmax sign", TaskDifficulty.MEDIUM, 15, false, true, Window.ALWAYS, null),
            new QuestDetails("Quick pop", TaskDifficulty.EASY, 1, false, false, Window.ALWAYS, null),
            new QuestDetails("Pop marathon", TaskDifficulty.MEDIUM, 2, false, false, Window.ALWAYS, null),
            new QuestDetails("Golden hour at the Ferris wheel", TaskDifficulty.MEDIUM, 15, false, false, Window.ENDS_IN_3_HOURS, "H"),
            new QuestDetails("Confetti cannon countdown", TaskDifficulty.EASY, 5, false, false, Window.ENDS_IN_45_MINUTES, "A",
                    CONFETTI_DESCRIPTION),
            new QuestDetails("Midnight stargazing", TaskDifficulty.EASY, 30, false, false, Window.TONIGHT_AT_23, "G"),
            new QuestDetails("The glowing mushroom", TaskDifficulty.HARD, 30, false, true, Window.ALWAYS, "F"),
            new QuestDetails("Nova Fizz tasting cart", TaskDifficulty.EASY, 5, false, false, Window.ALWAYS, "T"));

    private final OrganizationRepository organizations;
    private final QrCodeTaskRepository qrTasks;
    private final ActivityTaskRepository activities;
    private final PopBattleTaskRepository popBattles;
    private final MapLocationRepository locations;
    private final FestivalClock clock;

    DevQuestSeeder(OrganizationRepository organizations, QrCodeTaskRepository qrTasks,
            ActivityTaskRepository activities, PopBattleTaskRepository popBattles, MapLocationRepository locations,
            FestivalClock clock) {
        this.organizations = organizations;
        this.qrTasks = qrTasks;
        this.activities = activities;
        this.popBattles = popBattles;
        this.locations = locations;
        this.clock = clock;
    }

    /** Call before the demo tasks are seeded: gives renamed ones their new title (see {@link #RENAMED}). */
    void renameOldTasks() {
        RENAMED.forEach((oldTitle, newTitle) -> findTask(oldTitle).ifPresent(task -> {
            if (findTask(newTitle).isEmpty()) {
                task.setTitle(newTitle);
                task.setDescription(RENAMED_DESCRIPTIONS.getOrDefault(newTitle, task.getDescription()));
                task.setLocation(null);
                log.info("Dev seed: renamed '{}' to '{}'", oldTitle, newTitle);
            }
        }));
    }

    /** Call inside the seeding transaction, after the organizers' organization and demo tasks exist. */
    void seed(String organizersName) {
        Organization organizers = organizations.findByName(organizersName).orElse(null);
        if (organizers == null) {
            return;
        }
        Organization sponsor = sponsor();
        for (NewQrQuest quest : NEW_QR_QUESTS) {
            QrCodeTask task = qrTasks.findByTitle(quest.title()).orElseGet(() -> {
                QrCodeTask created = new QrCodeTask(quest.title(), quest.points(), quest.sponsored() ? sponsor : organizers);
                created.setDescription(quest.description());
                log.info("Dev seed: created QR quest '{}'", quest.title());
                return qrTasks.save(created);
            });
            log.debug("Dev seed: QR quest '{}' token {}", task.getTitle(), task.getQrToken());
        }
        DETAILS.forEach(this::apply);
    }

    private Organization sponsor() {
        return organizations.findByName(SPONSOR_NAME).orElseGet(() -> {
            Organization created = new Organization(SPONSOR_NAME);
            created.setDescription(SPONSOR_DESCRIPTION);
            created.setSponsor(true);
            log.info("Dev seed: created sponsor '{}'", SPONSOR_NAME);
            return organizations.save(created);
        });
    }

    private void apply(QuestDetails details) {
        findTask(details.title()).ifPresent(task -> {
            task.setDifficulty(details.difficulty());
            task.setEstimatedMinutes(details.minutes());
            task.setFeatured(details.featured());
            task.setSecret(details.secret());
            if (details.description() != null) {
                task.setDescription(details.description());
            }
            if (details.pinId() != null && task.getLocation() == null) {
                locations.findByPinId(details.pinId()).ifPresent(task::setLocation);
            }
            applyWindow(task, details.window());
        });
    }

    private Optional<? extends Task> findTask(String title) {
        Optional<? extends Task> qr = qrTasks.findByTitle(title);
        if (qr.isPresent()) {
            return qr;
        }
        Optional<? extends Task> activity = activities.findByTitle(title);
        return activity.isPresent() ? activity : popBattles.findByTitle(title);
    }

    /** Sets the window, or moves it forward once it has run out. */
    private void applyWindow(Task task, Window window) {
        Instant now = clock.now();
        boolean isStale = task.getEndsAt() == null || !now.isBefore(task.getEndsAt());
        switch (window) {
            case ALWAYS -> {
                task.setStartsAt(null);
                task.setEndsAt(null);
            }
            case ENDS_IN_3_HOURS -> {
                if (isStale) {
                    task.setStartsAt(null);
                    task.setEndsAt(now.plus(Duration.ofHours(3)));
                }
            }
            case ENDS_IN_45_MINUTES -> {
                if (isStale) {
                    task.setStartsAt(null);
                    task.setEndsAt(now.plus(Duration.ofMinutes(45)));
                }
            }
            case TONIGHT_AT_23 -> {
                if (isStale) {
                    ZonedDateTime tonight = ZonedDateTime.of(clock.today(), LocalTime.of(23, 0), FestivalClock.ZONE);
                    Instant opens = now.isBefore(tonight.toInstant()) ? tonight.toInstant() : tonight.plusDays(1).toInstant();
                    task.setStartsAt(opens);
                    task.setEndsAt(opens.plus(Duration.ofHours(3)));
                }
            }
        }
    }
}
