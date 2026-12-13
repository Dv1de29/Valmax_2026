package com.example.backend.task;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import com.example.backend.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

/** Admin task CRUD with the quest-board fields: featured, secret, difficulty, minutes and sponsors. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:admin-quest-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class AdminTaskQuestFieldsTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository users;

    @Autowired
    private OrganizationRepository organizations;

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

    /** Makes them an admin, then logs in again so the token carries ADMIN. */
    private String registerAdmin(String username) throws Exception {
        register(username);
        transactions.executeWithoutResult(status -> users.findByUsername(username).orElseThrow().setAdmin(true));
        String body = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s@example.com\",\"password\":\"secret-pass\"}".formatted(username)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.accessToken");
    }

    private ResultActions as(String token, MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    private ResultActions create(String admin, String json) throws Exception {
        return as(admin, post("/api/tasks").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void adminSetsQuestFieldsAndASponsorThenChangesThem() throws Exception {
        String admin = registerAdmin("quest.admin1");

        String body = create(admin, """
                {"type":"QR Code","title":"Tasting cart","points":150,"featured":true,"difficulty":"EASY",
                 "estimatedMinutes":5,"sponsorName":"Bubbly Brand A1"}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.featured").value(true))
                .andExpect(jsonPath("$.secret").value(false))
                .andExpect(jsonPath("$.difficulty").value("EASY"))
                .andExpect(jsonPath("$.estimatedMinutes").value(5))
                .andExpect(jsonPath("$.sponsorName").value("Bubbly Brand A1"))
                .andExpect(jsonPath("$.organizationName").value("Bubbly Brand A1"))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(body, "$.id");

        as(admin, patch("/api/tasks/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"featured\":false,\"difficulty\":\"HARD\",\"estimatedMinutes\":20}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.featured").value(false))
                .andExpect(jsonPath("$.difficulty").value("HARD"))
                .andExpect(jsonPath("$.estimatedMinutes").value(20))
                .andExpect(jsonPath("$.sponsorName").value("Bubbly Brand A1"));
    }

    @Test
    void anOrganizerCannotBeUsedAsASponsor() throws Exception {
        String admin = registerAdmin("quest.admin2");
        organizations.save(new Organization("Organizers A2"));

        create(admin, """
                {"type":"QR Code","title":"Not sponsored","points":100,"sponsorName":"Organizers A2"}
                """)
                .andExpect(status().isBadRequest());
    }

    @Test
    void secretQuestsAreHiddenFromPlayersButNotFromAdmins() throws Exception {
        String admin = registerAdmin("quest.admin3");
        String player = register("quest.player3");
        organizations.save(new Organization("Organizers A3"));
        String body = create(admin, """
                {"type":"QR Code","title":"Hidden lantern","points":200,"secret":true}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.secret").value(true))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(body, "$.id");

        as(player, get("/api/tasks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].title").value(Matchers.not(Matchers.hasItem("Hidden lantern"))));
        as(player, get("/api/tasks/" + id)).andExpect(status().isNotFound());

        as(admin, get("/api/tasks"))
                .andExpect(jsonPath("$[*].title").value(Matchers.hasItem("Hidden lantern")));
        as(admin, get("/api/tasks/" + id)).andExpect(status().isOk());
    }
}
