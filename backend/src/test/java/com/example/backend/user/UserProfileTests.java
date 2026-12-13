package com.example.backend.user;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import com.jayway.jsonpath.JsonPath;

/** {@code GET /api/users/profile/{id}}: anyone's profile page, without their email. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:user-profile-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class UserProfileTests {

    @Autowired
    private MockMvc mockMvc;

    /** Registers a user; returns {@code [accessToken, userId]}. */
    private String[] register(String username) throws Exception {
        String body = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%1$s@example.com","username":"%1$s","password":"secret-pass","displayName":"%1$s"}
                                """.formatted(username)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return new String[] {JsonPath.read(body, "$.accessToken"), JsonPath.read(body, "$.user.id")};
    }

    @Test
    void showsAnotherPlayersProfileWithoutTheirEmail() throws Exception {
        String[] viewer = register("profile.viewer");
        String[] other = register("profile.other");

        mockMvc.perform(get("/api/users/profile/" + other[1]).header(HttpHeaders.AUTHORIZATION, "Bearer " + viewer[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.username").value("profile.other"))
                .andExpect(jsonPath("$.user.email").doesNotExist())
                .andExpect(jsonPath("$.progress.level").isNumber())
                .andExpect(jsonPath("$.progress.coins").value(User.STARTING_COINS))
                .andExpect(jsonPath("$.progress.profileType").value("ROOKIE"))
                .andExpect(jsonPath("$.me").value(false));

        mockMvc.perform(get("/api/users/profile/" + viewer[1]).header(HttpHeaders.AUTHORIZATION, "Bearer " + viewer[0]))
                .andExpect(jsonPath("$.me").value(true));
        mockMvc.perform(get("/api/users/profile/" + UUID.randomUUID()).header(HttpHeaders.AUTHORIZATION, "Bearer " + viewer[0]))
                .andExpect(status().isNotFound());
    }
}
