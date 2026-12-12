package com.example.backend.task;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;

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
import com.jayway.jsonpath.JsonPath;

/** QR tasks end to end: scan → complete → XP. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:qr-task-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class QrTaskTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private QrCodeTaskRepository qrTasks;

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

    private ResultActions complete(String token, String qrToken) throws Exception {
        return as(token, post("/api/tasks/qr/complete").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + qrToken + "\"}"));
    }

    private QrCodeTask task(String title, int points, String organizationName) {
        Organization organization = organizations.findByName(organizationName)
                .orElseGet(() -> organizations.save(new Organization(organizationName)));
        return qrTasks.save(new QrCodeTask(title, points, organization));
    }

    @Test
    void scanningCompletesOnceAndGivesTheXp() throws Exception {
        String ana = register("qr.ana");
        QrCodeTask task = task("Find the hidden sign", 150, "Organizers QR 1");

        complete(ana, task.getQrToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.taskId").value(task.getId().toString()))
                .andExpect(jsonPath("$.title").value("Find the hidden sign"))
                .andExpect(jsonPath("$.multiplier").value(1.0))
                .andExpect(jsonPath("$.xpEarned").value(150))
                .andExpect(jsonPath("$.totalXp").value(150))
                .andExpect(jsonPath("$.level").value(1));

        complete(ana, task.getQrToken())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("already_completed"));
        as(ana, get("/api/users/me/progress")).andExpect(jsonPath("$.xp").value(150));
    }

    @Test
    void squadMultiplierBoostsTheXp() throws Exception {
        String lead = register("qr.lead");
        String mate = register("qr.mate");
        String created = as(lead, post("/api/squads").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"QR Crew\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String code = JsonPath.read(created, "$.joinCode");
        as(mate, post("/api/squads/join").contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"" + code + "\"}")).andExpect(status().isOk());
        QrCodeTask task = task("Dance at the main stage", 100, "Organizers QR 2");

        // Two members: x1.3.
        complete(lead, task.getQrToken())
                .andExpect(jsonPath("$.multiplier").value(1.3))
                .andExpect(jsonPath("$.xpEarned").value(130));
    }

    @Test
    void unknownInactiveAndExpiredTasksCantBeCompleted() throws Exception {
        String bob = register("qr.bob");
        complete(bob, "not-a-real-token")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("qr_task_not_found"));

        QrCodeTask inactive = task("Closed task", 10, "Organizers QR 3");
        inactive.setActive(false);
        qrTasks.save(inactive);
        complete(bob, inactive.getQrToken()).andExpect(jsonPath("$.error").value("task_unavailable"));

        QrCodeTask ended = task("Yesterday's task", 10, "Organizers QR 3");
        ended.setEndsAt(Instant.now().minusSeconds(60));
        qrTasks.save(ended);
        complete(bob, ended.getQrToken()).andExpect(jsonPath("$.error").value("task_unavailable"));
    }

    @Test
    void theCodesListOnlyExistsInDev() throws Exception {
        // This test runs with app.dev-seed.enabled=false, like production.
        as(register("qr.prod"), get("/api/dev/tasks/qr/codes")).andExpect(status().isNotFound());
    }
}
