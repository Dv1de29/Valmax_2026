package com.example.backend.leaderboard;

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
import org.springframework.transaction.support.TransactionTemplate;

import com.example.backend.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

/** Both leaderboards: total XP over the festival, and XP earned today; ranks share ties; my place is always there. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:leaderboard-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class LeaderboardTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private XpService xp;

    @Autowired
    private UserRepository users;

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

    private void award(String username, int amount, Instant at) {
        transactions.executeWithoutResult(status -> xp.award(users.findByUsername(username).orElseThrow(), amount, at));
    }

    private ResultActions board(String token, String period) throws Exception {
        return mockMvc.perform(get("/api/leaderboard").param("period", period)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    @Test
    void ranksTotalAndTodaysXpSeparately() throws Exception {
        String ana = register("lb.ana");
        register("lb.bob");
        register("lb.cid");
        String dan = register("lb.dan");
        Instant now = Instant.now();
        Instant twoDaysAgo = now.minus(Duration.ofDays(2));
        award("lb.ana", 500, twoDaysAgo);
        award("lb.ana", 100, now);
        award("lb.bob", 300, now);
        award("lb.bob", 50, now);
        award("lb.cid", 350, twoDaysAgo);

        // Festival: ana 600, bob 350, cid 350 (tie shares rank 2); dan has none, so no rank.
        board(dan, "FESTIVAL")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.day").doesNotExist())
                .andExpect(jsonPath("$.entries[0].user.username").value("lb.ana"))
                .andExpect(jsonPath("$.entries[0].rank").value(1))
                .andExpect(jsonPath("$.entries[0].xp").value(600))
                .andExpect(jsonPath("$.entries[1].rank").value(2))
                .andExpect(jsonPath("$.entries[2].rank").value(2))
                .andExpect(jsonPath("$.entries[?(@.user.username == 'lb.dan')]").isEmpty())
                .andExpect(jsonPath("$.me.rank").doesNotExist())
                .andExpect(jsonPath("$.me.xp").value(0));

        // Today: bob 350 (two awards add up), ana 100; cid earned nothing today.
        board(ana, "DAILY")
                .andExpect(jsonPath("$.day").isNotEmpty())
                .andExpect(jsonPath("$.entries[*].user.username").value(Matchers.contains("lb.bob", "lb.ana")))
                .andExpect(jsonPath("$.entries[0].xp").value(350))
                .andExpect(jsonPath("$.entries[1].isMe").value(true))
                .andExpect(jsonPath("$.me.rank").value(2))
                .andExpect(jsonPath("$.me.xp").value(100));

        board(ana, "WEEKLY").andExpect(status().isBadRequest());
    }
}
