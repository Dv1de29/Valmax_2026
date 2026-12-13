package com.example.backend.map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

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
import org.springframework.transaction.support.TransactionTemplate;

import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.task.ActivityTask;
import com.example.backend.task.ActivityTaskRepository;
import com.example.backend.task.QrCodeTask;
import com.example.backend.task.QrCodeTaskRepository;
import com.jayway.jsonpath.JsonPath;

/** The map: walking up to a place pays its pin XP once; tasks on pins come with my own status. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:map-state-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class MapStateTests {

    private static final String DEMO_WALK = "{\"method\":\"DEMO\"}";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private OrganizationRepository organizations;

    @Autowired
    private QrCodeTaskRepository qrTasks;

    @Autowired
    private ActivityTaskRepository activities;

    @Autowired
    private MapLocationRepository locations;

    @Autowired
    private TransactionTemplate transactions;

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

    private ResultActions unlock(String token, String pinId) throws Exception {
        return as(token, post("/api/map/unlock/" + pinId).contentType(MediaType.APPLICATION_JSON).content(DEMO_WALK));
    }

    @Test
    void walkingUpToAPlacePaysItsPinXpOnce() throws Exception {
        String token = register("map.walker");
        int arenaXp = locations.findByPinId("A").orElseThrow().getUnlockXp();

        as(token, get("/api/map/state"))
                .andExpect(jsonPath("$.unlockedPinIds").value(Matchers.contains(MapService.ENTRANCE_PIN_ID)))
                .andExpect(jsonPath("$.pinXp").value(0));

        unlock(token, "A")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.xpAwarded").value(arenaXp))
                .andExpect(jsonPath("$.pinXp").value(arenaXp))
                .andExpect(jsonPath("$.unlockedPinIds").value(Matchers.contains(MapService.ENTRANCE_PIN_ID, "A")));
        unlock(token, "A").andExpect(jsonPath("$.xpAwarded").value(0)).andExpect(jsonPath("$.pinXp").value(arenaXp));
        unlock(token, MapService.ENTRANCE_PIN_ID).andExpect(jsonPath("$.xpAwarded").value(0));

        // Pin XP is real XP: it's in my total (and today's leaderboard).
        as(token, get("/api/users/me/progress")).andExpect(jsonPath("$.xp").value(arenaXp));
        as(token, get("/api/leaderboard").param("period", "DAILY")).andExpect(jsonPath("$.me.xp").value(arenaXp));

        unlock(token, "nowhere").andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("pin_not_found"));
        as(token, post("/api/map/unlock/A").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void tasksOnPinsComeWithMyStatus() throws Exception {
        String token = register("map.quester");
        UUID[] ids = transactions.execute(status -> {
            Organization organizers = organizations.save(new Organization("Map Quest Organizers"));
            QrCodeTask sign = new QrCodeTask("Map sign", 100, organizers);
            sign.setLocation(locations.findByPinId("B").orElseThrow());
            ActivityTask kart = new ActivityTask("Map kart", 200, organizers);
            kart.setLocation(locations.findByPinId("E").orElseThrow());
            activities.save(new ActivityTask("Nowhere activity", 50, organizers));
            return new UUID[] {qrTasks.save(sign).getId(), activities.save(kart).getId()};
        });
        String signToken = qrTasks.findById(ids[0]).orElseThrow().getQrToken();

        as(token, get("/api/map/state"))
                .andExpect(jsonPath("$.tasks[?(@.title == 'Map sign')].pinId").value("B"))
                .andExpect(jsonPath("$.tasks[?(@.title == 'Map sign')].kind").value("QR_CODE"))
                .andExpect(jsonPath("$.tasks[?(@.title == 'Map sign')].status").value("AVAILABLE"))
                .andExpect(jsonPath("$.tasks[?(@.title == 'Map kart')].kind").value("ACTIVITY"))
                .andExpect(jsonPath("$.tasks[?(@.title == 'Nowhere activity')]").isEmpty());

        as(token, post("/api/tasks/qr/complete").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"" + signToken + "\"}")).andExpect(status().isOk());
        as(token, post("/api/tasks/activities/" + ids[1] + "/start")).andExpect(status().isOk());

        as(token, get("/api/map/state"))
                .andExpect(jsonPath("$.tasks[?(@.title == 'Map sign')].status").value("COMPLETED"))
                .andExpect(jsonPath("$.tasks[?(@.title == 'Map kart')].status").value("IN_PROGRESS"));
        // Task XP is not pin XP.
        as(token, get("/api/map/state")).andExpect(jsonPath("$.pinXp").value(0));
    }
}
