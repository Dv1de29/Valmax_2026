package com.example.backend.common.dev;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Optional;

import com.example.backend.common.time.FestivalClock;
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
 * (featured, secret, difficulty, minutes) of all demo tasks. Re-applied on every start, and time windows
 * that ran out are moved forward, so the board always has something live. All names are fictional.
 */
@Component
class DevQuestSeeder {

    private static final Logger log = LoggerFactory.getLogger(DevQuestSeeder.class);

    static final String SPONSOR_NAME = "Nova Fizz";
    private static final String SPONSOR_DESCRIPTION = "Sparkling drinks brand presenting tasting quests.";

    /** How a demo quest's time window is set. */
    enum Window { ALWAYS, ENDS_IN_3_HOURS, ENDS_IN_45_MINUTES, TONIGHT_AT_23 }

    record QuestDetails(String title, TaskDifficulty difficulty, int minutes, boolean featured, boolean secret,
            Window window) {
    }

    /** A QR quest to create if missing; {@code sponsored} ones belong to {@link #SPONSOR_NAME}. */
    record NewQrQuest(String title, int points, String description, boolean sponsored) {
    }

    static final List<NewQrQuest> NEW_QR_QUESTS = List.of(
            new NewQrQuest("Golden hour at the Ferris wheel", 180,
                    "Ride the Ferris wheel at sunset and scan the code inside your gondola.", false),
            new NewQrQuest("Confetti cannon countdown", 120,
                    "Be at the Beach Stage when the confetti cannons fire and scan the code on the barrier.", false),
            new NewQrQuest("Midnight stargazing", 200,
                    "Join the telescopes at the Museum of Planets and scan the code on the dome.", false),
            new NewQrQuest("The glowing mushroom", 250,
                    "A glowing mushroom hides off the main paths. Find it and scan the code at its base.", false),
            new NewQrQuest("Nova Fizz tasting cart", 150,
                    "Find the Nova Fizz cart, try a flavour and scan the code on the counter.", true));

    static final List<QuestDetails> DETAILS = List.of(
            new QuestDetails("Dance battle at the Beach Stage", TaskDifficulty.HARD, 20, true, false, Window.ALWAYS),
            new QuestDetails("Silent disco workshop", TaskDifficulty.MEDIUM, 20, false, false, Window.ALWAYS),
            new QuestDetails("Find the hidden Valmax sign", TaskDifficulty.MEDIUM, 15, false, true, Window.ALWAYS),
            new QuestDetails("Quick pop", TaskDifficulty.EASY, 1, false, false, Window.ALWAYS),
            new QuestDetails("Pop marathon", TaskDifficulty.MEDIUM, 2, false, false, Window.ALWAYS),
            new QuestDetails("Golden hour at the Ferris wheel", TaskDifficulty.MEDIUM, 15, false, false, Window.ENDS_IN_3_HOURS),
            new QuestDetails("Confetti cannon countdown", TaskDifficulty.EASY, 5, false, false, Window.ENDS_IN_45_MINUTES),
            new QuestDetails("Midnight stargazing", TaskDifficulty.EASY, 30, false, false, Window.TONIGHT_AT_23),
            new QuestDetails("The glowing mushroom", TaskDifficulty.HARD, 30, false, true, Window.ALWAYS),
            new QuestDetails("Nova Fizz tasting cart", TaskDifficulty.EASY, 5, false, false, Window.ALWAYS));

    private final OrganizationRepository organizations;
    private final QrCodeTaskRepository qrTasks;
    private final ActivityTaskRepository activities;
    private final PopBattleTaskRepository popBattles;
    private final FestivalClock clock;

    DevQuestSeeder(OrganizationRepository organizations, QrCodeTaskRepository qrTasks,
            ActivityTaskRepository activities, PopBattleTaskRepository popBattles, FestivalClock clock) {
        this.organizations = organizations;
        this.qrTasks = qrTasks;
        this.activities = activities;
        this.popBattles = popBattles;
        this.clock = clock;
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
