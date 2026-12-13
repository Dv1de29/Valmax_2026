package com.example.backend.map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.support.TransactionTemplate;

import com.example.backend.common.error.ApiException;
import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.task.ActivityTask;
import com.example.backend.task.ActivityTaskRepository;
import com.jayway.jsonpath.JsonPath;

/** The map's pins become map locations on start, and tasks are placed on them by pin id. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:map-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class MapLocationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private MapLocationRepository locations;

    @Autowired
    private MapLocationSync sync;

    @Autowired
    private OrganizationRepository organizations;

    @Autowired
    private MapLocationService locationService;

    @Autowired
    private ActivityTaskRepository activities;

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

    @Test
    void mapPinsAreListedAsLocations() throws Exception {
        String token = register("map.viewer");

        as(token, get("/api/map/locations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.pinId == 'A')].name").value("NIBIRU ARENA"))
                .andExpect(jsonPath("$[?(@.pinId == 'A')].category").value("VENUE"))
                .andExpect(jsonPath("$[?(@.pinId == 'E_kart')].category").value("EXPERIENCE"));
    }

    @Test
    void syncUpdatesPinsAndDeactivatesOnesNoLongerOnTheMap() throws Exception {
        MapLocation gone = locations.save(new MapLocation("removed_pin", "Old stand", MapLocationCategory.FOOD, 0.1, 0.1));
        MapLocation arena = locations.findByPinId("A").orElseThrow();
        arena.setName("Renamed");
        locations.save(arena);

        sync.run(new DefaultApplicationArguments());

        assertThat(locations.findById(gone.getId()).orElseThrow().isActive()).isFalse();
        assertThat(locations.findByPinId("A").orElseThrow().getName()).isEqualTo("NIBIRU ARENA");
        assertThat(locations.findAll().stream().filter(location -> location.getPinId().equals("A"))).hasSize(1);
    }

    @Test
    void tasksShowTheirPlaceAndUnknownPinsAreRefused() throws Exception {
        String token = register("map.player");
        transactions.executeWithoutResult(status -> {
            Organization organization = organizations.findByName("Map Organizers")
                    .orElseGet(() -> organizations.save(new Organization("Map Organizers")));
            ActivityTask atArena = new ActivityTask("Arena check-in", 50, organization);
            atArena.setLocation(locationService.resolveForTask("A"));
            activities.save(atArena);
            activities.save(new ActivityTask("Anywhere quiz", 20, organization));
        });

        as(token, get("/api/tasks/activities"))
                .andExpect(jsonPath("$[?(@.title == 'Arena check-in')].location.pinId").value("A"))
                .andExpect(jsonPath("$[?(@.title == 'Arena check-in')].location.name").value("NIBIRU ARENA"))
                .andExpect(jsonPath("$[?(@.title == 'Anywhere quiz')].location").value(Matchers.contains(Matchers.nullValue())));
        assertThat(locationService.resolveForTask(" ")).isNull();
        assertThatThrownBy(() -> locationService.resolveForTask("nowhere"))
                .isInstanceOfSatisfying(ApiException.class, error -> assertThat(error.getCode()).isEqualTo("unknown_location"));
    }
}
