package com.example.backend.quest;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.time.Instant;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.task.ActivityTask;
import com.example.backend.task.ActivityTaskRepository;
import com.example.backend.task.QrCodeTask;
import com.example.backend.task.QrCodeTaskRepository;
import com.example.backend.task.TaskDifficulty;
import com.jayway.jsonpath.JsonPath;

/** The quest board: statuses per player, secret quests stay hidden until found, windows and sponsors. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:quest-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class QuestBoardTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private QrCodeTaskRepository qrTasks;

    @Autowired
    private ActivityTaskRepository activities;

    @Autowired
    private OrganizationRepository organizations;

    private String register(String username) throws Exception {
        String body = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%1$s@example.com","username":"%1$s","password":"secret-pass","displayName":"%1$s"}
                                """.formatted(username)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.accessToken");
    }

    private ResultActions as(String token, MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    private Organization organization(String name, boolean sponsor) {
        return organizations.findByName(name).orElseGet(() -> {
            Organization created = new Organization(name);
            created.setSponsor(sponsor);
            return organizations.save(created);
        });
    }

    private QrCodeTask qr(String title, int points, Organization organization) {
        return qrTasks.save(new QrCodeTask(title, points, organization));
    }

    private void scan(String player, QrCodeTask task) throws Exception {
        as(player, post("/api/tasks/qr/complete").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"%s\"}".formatted(task.getQrToken())))
                .andExpect(status().isOk());
    }

    /** JsonPath to one quest on the board, by task id. */
    private String quest(String taskId) {
        return "$.quests[?(@.taskId == '%s')]".formatted(taskId);
    }

    @Test
    void secretQuestShowsOnlyAHintUntilFoundThenCompletes() throws Exception {
        String player = register("quest.secret");
        QrCodeTask secret = new QrCodeTask("Hidden mushroom", 250, organization("Organizers Q1", false));
        secret.setSecret(true);
        secret.setDescription("Behind the dome.");
        secret.setDifficulty(TaskDifficulty.HARD);
        secret.setEstimatedMinutes(30);
        secret = qrTasks.save(secret);

        as(player, get("/api/quests"))
                .andExpect(status().isOk())
                .andExpect(jsonPath(quest(secret.getId().toString()) + ".title").value(Matchers.contains((Object) null)))
                .andExpect(jsonPath(quest(secret.getId().toString()) + ".description").value(Matchers.contains((Object) null)))
                .andExpect(jsonPath(quest(secret.getId().toString()) + ".status").value(Matchers.contains("AVAILABLE")))
                .andExpect(jsonPath(quest(secret.getId().toString()) + ".difficulty").value(Matchers.contains("HARD")));

        scan(player, secret);

        as(player, get("/api/quests"))
                .andExpect(jsonPath(quest(secret.getId().toString()) + ".title").value(Matchers.contains("Hidden mushroom")))
                .andExpect(jsonPath(quest(secret.getId().toString()) + ".status").value(Matchers.contains("COMPLETED")))
                .andExpect(jsonPath(quest(secret.getId().toString()) + ".xpEarned").value(Matchers.contains(250)))
                .andExpect(jsonPath("$.xpEarned").value(Matchers.greaterThanOrEqualTo(250)));
    }

    @Test
    void startedActivityIsInProgressAndOnlyForThatPlayer() throws Exception {
        String player = register("quest.act");
        String other = register("quest.other");
        ActivityTask dance = activities.save(new ActivityTask("Board dance", 200, organization("Organizers Q2", false)));

        as(player, post("/api/tasks/activities/" + dance.getId() + "/start")).andExpect(status().isOk());

        as(player, get("/api/quests"))
                .andExpect(jsonPath(quest(dance.getId().toString()) + ".status").value(Matchers.contains("IN_PROGRESS")))
                .andExpect(jsonPath(quest(dance.getId().toString()) + ".sessionId").value(Matchers.everyItem(Matchers.notNullValue())));
        as(other, get("/api/quests"))
                .andExpect(jsonPath(quest(dance.getId().toString()) + ".status").value(Matchers.contains("AVAILABLE")));
    }

    @Test
    void upcomingIsLockedEndedIsGoneAndSponsorsAreNamed() throws Exception {
        String player = register("quest.window");
        Organization organizers = organization("Organizers Q3", false);
        QrCodeTask upcoming = new QrCodeTask("Later tonight", 100, organizers);
        upcoming.setStartsAt(Instant.now().plus(Duration.ofHours(2)));
        upcoming = qrTasks.save(upcoming);
        QrCodeTask ended = new QrCodeTask("Yesterday", 100, organizers);
        ended.setEndsAt(Instant.now().minus(Duration.ofHours(1)));
        ended = qrTasks.save(ended);
        QrCodeTask sponsored = qr("Tasting cart", 150, organization("Fizzy Brand Q3", true));

        as(player, get("/api/quests"))
                .andExpect(jsonPath(quest(upcoming.getId().toString()) + ".status").value(Matchers.contains("LOCKED")))
                .andExpect(jsonPath(quest(upcoming.getId().toString()) + ".lockReason").value(Matchers.contains("UPCOMING")))
                .andExpect(jsonPath(quest(ended.getId().toString())).value(Matchers.empty()))
                .andExpect(jsonPath(quest(sponsored.getId().toString()) + ".sponsorName").value(Matchers.contains("Fizzy Brand Q3")))
                .andExpect(jsonPath("$.battles.max").value(3));
    }
}
