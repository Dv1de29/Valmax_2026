package com.example.backend.map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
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
import org.springframework.transaction.support.TransactionTemplate;

import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

/** Hidden packages: organizers hide them, the first player to reach one gets its XP, the rest see it gone. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:map-drop-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class MapDropTests {

    private static final String WALK = "{\"method\":\"DEMO\"}";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository users;

    @Autowired
    private DropSpotRepository spots;

    @Autowired
    private OrganizationRepository organizations;

    @Autowired
    private MapDropRepository drops;

    @Autowired
    private MapDropService dropService;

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

    private ResultActions claim(String token, String dropId) throws Exception {
        return as(token, post("/api/map/drops/" + dropId + "/claim").contentType(MediaType.APPLICATION_JSON).content(WALK));
    }

    @Test
    void firstPlayerToReachAPackageGetsItsXp() throws Exception {
        String staff = register("drop.staff");
        String ana = register("drop.ana");
        String bob = register("drop.bob");
        transactions.executeWithoutResult(status -> users.findByUsername("drop.staff").orElseThrow()
                .setOrganization(organizations.save(new Organization("Drop Organizers"))));
        String spawn = "{\"reason\":\"BOTTLENECK\",\"sourcePinId\":\"A\"}";

        as(ana, post("/api/map/drops").contentType(MediaType.APPLICATION_JSON).content(spawn))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.error").value("not_in_organization"));
        String created = as(staff, post("/api/map/drops").contentType(MediaType.APPLICATION_JSON).content(spawn))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.rewardXp").value(MapDropService.BOTTLENECK_REWARD_XP))
                .andExpect(jsonPath("$.multiplier").value(MapDropService.BOTTLENECK_MULTIPLIER))
                .andExpect(jsonPath("$.perk").doesNotExist())
                .andExpect(jsonPath("$.expiresAt").isNotEmpty())
                .andReturn().getResponse().getContentAsString();
        String dropId = JsonPath.read(created, "$.id");
        int payout = MapDropService.BOTTLENECK_REWARD_XP * MapDropService.BOTTLENECK_MULTIPLIER;

        as(bob, get("/api/map/state")).andExpect(jsonPath("$.drops[?(@.id == '" + dropId + "')].status").value("ACTIVE"));

        claim(ana, dropId).andExpect(status().isOk())
                .andExpect(jsonPath("$.xpAwarded").value(payout))
                .andExpect(jsonPath("$.packageXp").value(payout))
                .andExpect(jsonPath("$.drop.status").value("COLLECTED"));
        claim(ana, dropId).andExpect(jsonPath("$.xpAwarded").value(0));
        claim(bob, dropId).andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("drop_taken"));

        // Real XP; Ana still sees it (it clears her fog), Bob doesn't.
        as(ana, get("/api/users/me/progress")).andExpect(jsonPath("$.xp").value(payout));
        as(ana, get("/api/map/state"))
                .andExpect(jsonPath("$.packageXp").value(payout))
                .andExpect(jsonPath("$.drops[?(@.id == '" + dropId + "')].status").value("COLLECTED"));
        as(bob, get("/api/map/state")).andExpect(jsonPath("$.drops[?(@.id == '" + dropId + "')]").isEmpty());
    }

    @Test
    void expiredPackagesAreGoneAndSeedsArePlacedOnce() throws Exception {
        String cara = register("drop.cara");
        MapDrop old = drops.save(new MapDrop(spots.findAllByOrderByPositionAsc().get(1), 20, 30, 100, 1, MapDrop.Reason.ORGANIZER,
                Instant.now().minus(Duration.ofMinutes(1))));

        claim(cara, old.getId().toString()).andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("drop_expired"));
        as(cara, get("/api/map/state")).andExpect(jsonPath("$.drops[?(@.id == '" + old.getId() + "')]").isEmpty());

        dropService.placeSeedDrops();
        dropService.placeSeedDrops();
        long seeds = drops.findAll().stream().filter(drop -> drop.getReason() == MapDrop.Reason.SEED).count();
        assertThat(seeds).isEqualTo(spots.findAll().stream().filter(DropSpot::isSeed).count());
        claim(cara, "00000000-0000-0000-0000-000000000000").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("drop_not_found"));
    }
}
