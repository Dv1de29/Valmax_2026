package com.example.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
import org.springframework.transaction.support.TransactionTemplate;

import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

/** Register → login → call a protected endpoint → refresh (rotation, reuse detection) → logout. */
@SpringBootTest
@AutoConfigureMockMvc
class AuthFlowTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository users;

    @Autowired
    private OrganizationRepository organizations;

    @Autowired
    private TransactionTemplate transactions;

    private ResultActions postJson(String url, String json) throws Exception {
        return mockMvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private String register(String name) throws Exception {
        return postJson("/api/auth/register", """
                {"email":"%1$s@Example.com","username":"%1$s","password":"secret-pass","displayName":"%1$s"}
                """.formatted(name))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
    }

    private String login(String name) throws Exception {
        return postJson("/api/auth/login", """
                {"email":"%s@example.com","password":"secret-pass"}
                """.formatted(name))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private ResultActions refresh(String refreshToken) throws Exception {
        return postJson("/api/auth/refresh", "{\"refreshToken\":\"" + refreshToken + "\"}");
    }

    @Test
    void healthIsPublicAndProtectedEndpointsNeedAToken() throws Exception {
        mockMvc.perform(get("/api/health")).andExpect(status().isOk());
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("unauthorized"));
        mockMvc.perform(get("/api/users/me").header(HttpHeaders.AUTHORIZATION, "Bearer not-a-jwt"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("unauthorized"));
    }

    @Test
    void registerThenLoginGivesTokensThatOpenProtectedEndpoints() throws Exception {
        String registered = register("ana");
        assertThat(JsonPath.<String>read(registered, "$.user.email")).isEqualTo("ana@example.com");
        assertThat(registered).doesNotContain("passwordHash").doesNotContain("secret-pass");

        String session = login("ana");
        String accessToken = JsonPath.read(session, "$.accessToken");
        assertThat(JsonPath.<String>read(session, "$.refreshToken")).isNotBlank();

        mockMvc.perform(get("/api/users/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("ana"))
                .andExpect(jsonPath("$.role").value("USER"));
    }

    @Test
    void meIncludesTheOrganization() throws Exception {
        String accessToken = JsonPath.read(register("orla"), "$.accessToken");
        mockMvc.perform(get("/api/users/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.organization").value(Matchers.nullValue()));

        Organization crew = organizations.save(new Organization("Main Stage Crew"));
        transactions.executeWithoutResult(status ->
                users.findByUsername("orla").orElseThrow().setOrganization(crew));

        mockMvc.perform(get("/api/users/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ORGANIZATION_MEMBER"))
                .andExpect(jsonPath("$.organization.id").value(crew.getId().toString()))
                .andExpect(jsonPath("$.organization.name").value("Main Stage Crew"));
    }

    @Test
    void wrongPasswordAndUnknownEmailGetTheSameAnswer() throws Exception {
        register("bob");

        postJson("/api/auth/login", "{\"email\":\"bob@example.com\",\"password\":\"wrong-pass\"}")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("invalid_credentials"));
        postJson("/api/auth/login", "{\"email\":\"nobody@example.com\",\"password\":\"wrong-pass\"}")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("invalid_credentials"));
    }

    @Test
    void duplicateEmailOrUsernameIsAConflictWithItsOwnCode() throws Exception {
        register("cara");
        postJson("/api/auth/register", """
                {"email":"CARA@example.com","username":"cara2","password":"secret-pass","displayName":"Cara"}
                """)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("email_taken"));
        postJson("/api/auth/register", """
                {"email":"cara2@example.com","username":"Cara","password":"secret-pass","displayName":"Cara"}
                """)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("username_taken"));
    }

    @Test
    void refreshRotatesTokensAndReusingAnOldOneRevokesEverything() throws Exception {
        String first = JsonPath.read(register("dan"), "$.refreshToken");

        String second = JsonPath.read(
                refresh(first).andExpect(status().isOk()).andReturn().getResponse().getContentAsString(),
                "$.refreshToken");
        assertThat(second).isNotEqualTo(first);

        // The old token was used again: treated as stolen, so all of dan's sessions end.
        refresh(first).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("invalid_refresh_token"));
        refresh(second).andExpect(status().isUnauthorized());
    }

    @Test
    void logoutEndsTheSession() throws Exception {
        String refreshToken = JsonPath.read(register("eve"), "$.refreshToken");

        postJson("/api/auth/logout", "{\"refreshToken\":\"" + refreshToken + "\"}")
                .andExpect(status().isNoContent());
        refresh(refreshToken).andExpect(status().isUnauthorized());
    }

    @Test
    void invalidRegistrationListsFieldErrors() throws Exception {
        postJson("/api/auth/register", """
                {"email":"not-an-email","username":"x","password":"short","displayName":""}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("validation_failed"))
                .andExpect(jsonPath("$.fields.email").exists())
                .andExpect(jsonPath("$.fields.username").exists())
                .andExpect(jsonPath("$.fields.password").exists())
                .andExpect(jsonPath("$.fields.displayName").exists());
    }
}
