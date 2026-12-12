package com.example.backend.friendship;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.jayway.jsonpath.JsonPath;

/** Friend requests end to end, plus user search, through the HTTP API. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:friends-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class FriendsAndSearchTests {

    @Autowired
    private MockMvc mockMvc;

    /** A registered user: their access token and id. */
    private record Account(String token, String id) {
    }

    private Account register(String username, String displayName) throws Exception {
        String body = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s@example.com","username":"%s","password":"secret-pass","displayName":"%s"}
                                """.formatted(username.replace('.', '-'), username, displayName)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return new Account(JsonPath.read(body, "$.accessToken"), JsonPath.read(body, "$.user.id"));
    }

    private ResultActions as(Account account, MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer " + account.token()));
    }

    private ResultActions sendRequest(Account from, Account to) throws Exception {
        return as(from, post("/api/friends/requests")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"userId\":\"" + to.id() + "\"}"));
    }

    private String requestId(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id");
    }

    @Test
    void sendAcceptListAndRemoveAFriend() throws Exception {
        Account ana = register("ana", "Ana");
        Account bob = register("bob", "Bob");

        String id = requestId(sendRequest(ana, bob)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.relationship").value("REQUEST_SENT"))
                .andExpect(jsonPath("$.user.username").value("bob"))
                .andExpect(jsonPath("$.user.email").doesNotExist()));

        as(bob, get("/api/friends/requests/incoming"))
                .andExpect(jsonPath("$.items[0].id").value(id))
                .andExpect(jsonPath("$.items[0].user.username").value("ana"))
                .andExpect(jsonPath("$.items[0].relationship").value("REQUEST_RECEIVED"))
                .andExpect(jsonPath("$.totalItems").value(1));
        as(bob, get("/api/friends/requests/outgoing")).andExpect(jsonPath("$.items").isEmpty());
        as(ana, get("/api/friends/requests/outgoing")).andExpect(jsonPath("$.items[0].id").value(id));
        as(ana, get("/api/friends/requests/incoming")).andExpect(jsonPath("$.items").isEmpty());

        // Only the person asked can accept.
        as(ana, post("/api/friends/requests/" + id + "/accept"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("not_recipient"));
        as(bob, post("/api/friends/requests/" + id + "/accept"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.relationship").value("FRIENDS"));

        as(ana, get("/api/friends")).andExpect(jsonPath("$.items[0].user.username").value("bob"));
        as(bob, get("/api/friends")).andExpect(jsonPath("$.items[0].user.username").value("ana"));
        sendRequest(ana, bob).andExpect(status().isConflict()).andExpect(jsonPath("$.error").value("already_friends"));

        as(bob, delete("/api/friends/" + ana.id())).andExpect(status().isNoContent());
        as(ana, get("/api/friends")).andExpect(jsonPath("$.items").isEmpty());
    }

    @Test
    void requestingSomeoneWhoAlreadyAskedYouMakesYouFriends() throws Exception {
        Account cara = register("cara", "Cara");
        Account dan = register("dan", "Dan");

        sendRequest(cara, dan).andExpect(status().isOk());
        sendRequest(cara, dan).andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("request_already_sent"));
        sendRequest(dan, cara).andExpect(status().isOk()).andExpect(jsonPath("$.relationship").value("FRIENDS"));
    }

    @Test
    void declineThenAskAgainAndCancel() throws Exception {
        Account eve = register("eve", "Eve");
        Account finn = register("finn", "Finn");

        String id = requestId(sendRequest(eve, finn));
        as(finn, post("/api/friends/requests/" + id + "/decline")).andExpect(status().isNoContent());
        as(finn, post("/api/friends/requests/" + id + "/accept"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("not_pending"));

        // A declined pair can ask again (same row, reopened)...
        String again = requestId(sendRequest(eve, finn).andExpect(status().isOk()));
        assertThat(again).isEqualTo(id);
        // ...and the sender can withdraw it.
        as(finn, delete("/api/friends/requests/" + id)).andExpect(status().isForbidden());
        as(eve, delete("/api/friends/requests/" + id)).andExpect(status().isNoContent());
        as(finn, get("/api/friends/requests/incoming")).andExpect(jsonPath("$.items").isEmpty());
    }

    @Test
    void requestsAreInvisibleToOthersAndSelfOrUnknownTargetsFail() throws Exception {
        Account gus = register("gus", "Gus");
        Account hana = register("hana", "Hana");
        Account ivo = register("ivo", "Ivo");

        String id = requestId(sendRequest(gus, hana));
        as(ivo, post("/api/friends/requests/" + id + "/accept")).andExpect(status().isNotFound());

        sendRequest(gus, gus).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("cannot_befriend_self"));
        as(gus, post("/api/friends/requests")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"userId\":\"" + UUID.randomUUID() + "\"}"))
                .andExpect(status().isNotFound());
        as(gus, get("/api/friends")).andExpect(status().isOk());
        mockMvc.perform(get("/api/friends")).andExpect(status().isUnauthorized());
    }

    @Test
    void searchMatchesUsernameOrNameAndShowsTheRelationship() throws Exception {
        Account me = register("searcher", "Searcher");
        Account alexR = register("alex.rivera", "Alex Rivera");
        register("alexandra", "Alexandra Pop");
        register("sam_alexis", "Sam");
        register("jordan", "Jordan Alexander");
        register("zed", "Zed");
        sendRequest(me, alexR);

        String body = as(me, get("/api/users/search").queryParam("query", "ALEX"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        List<String> usernames = JsonPath.read(body, "$[*].user.username");
        List<Map<String, Object>> results = JsonPath.read(body, "$");

        // Username prefix matches first, then other matches (username or display name); not me, not zed.
        assertThat(usernames).containsExactly("alex.rivera", "alexandra", "jordan", "sam_alexis");
        assertThat(results.get(0).get("relationship")).isEqualTo("REQUEST_SENT");
        assertThat(results.get(1).get("relationship")).isEqualTo("NONE");
        assertThat(body).doesNotContain("@example.com");
    }

    @Test
    void searchLimitWildcardsAndValidation() throws Exception {
        Account me = register("finder", "Finder");
        for (int i = 0; i < 5; i++) {
            register("crowd" + i, "Crowd " + i);
        }

        as(me, get("/api/users/search").queryParam("query", "crowd").queryParam("limit", "3"))
                .andExpect(jsonPath("$.length()").value(3));
        as(me, get("/api/users/search").queryParam("query", "@crowd"))
                .andExpect(jsonPath("$.length()").value(5));
        // "_" and "%" are literal, not wildcards.
        as(me, get("/api/users/search").queryParam("query", "%")).andExpect(jsonPath("$").isEmpty());
        as(me, get("/api/users/search").queryParam("query", "   ")).andExpect(jsonPath("$").isEmpty());
        as(me, get("/api/users/search").queryParam("query", "crowd").queryParam("limit", "0"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("validation_failed"))
                .andExpect(jsonPath("$.fields.limit").exists());
        as(me, get("/api/users/search").queryParam("query", "crowd").queryParam("limit", "51"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void friendsListIsPagedAndSortedByName() throws Exception {
        Account me = register("pager", "Pager");
        String[] names = {"Zara", "adam", "Mia", "Bo", "Lena", "Cy", "Ivy", "Dee", "Eli", "Fay", "Gus Two", "Hal"};
        for (int i = 0; i < names.length; i++) {
            Account friend = register("pf" + i, names[i]);
            sendRequest(friend, me);
            sendRequest(me, friend); // they asked first → friends
        }

        String first = as(me, get("/api/friends").queryParam("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.totalItems").value(12))
                .andExpect(jsonPath("$.hasMore").value(true))
                .andReturn().getResponse().getContentAsString();
        List<String> firstNames = JsonPath.read(first, "$.items[*].user.displayName");
        assertThat(firstNames).hasSize(10).startsWith("adam", "Bo", "Cy");

        as(me, get("/api/friends").queryParam("page", "1").queryParam("size", "10"))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[1].user.displayName").value("Zara"))
                .andExpect(jsonPath("$.hasMore").value(false));

        as(me, get("/api/friends").queryParam("page", "-1")).andExpect(status().isBadRequest());
        as(me, get("/api/friends").queryParam("size", "51")).andExpect(status().isBadRequest());
    }

    @Test
    void suggestionsAreRandomPeopleIAmNotConnectedWith() throws Exception {
        Account me = register("suggestme", "Suggest Me");
        Account friend = register("sg.friend", "Friend");
        Account asked = register("sg.asked", "Asked");
        Account asker = register("sg.asker", "Asker");
        Account declined = register("sg.declined", "Declined");
        sendRequest(friend, me);
        sendRequest(me, friend);
        sendRequest(me, asked);
        sendRequest(asker, me);
        String declinedId = requestId(sendRequest(declined, me));
        as(me, post("/api/friends/requests/" + declinedId + "/decline"));

        String body = as(me, get("/api/users/suggestions").queryParam("limit", "50"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        List<String> usernames = JsonPath.read(body, "$[*].user.username");
        List<String> relationships = JsonPath.read(body, "$[*].relationship");

        assertThat(usernames)
                .contains("sg.declined")
                .doesNotContain("suggestme", "sg.friend", "sg.asked", "sg.asker");
        assertThat(relationships).containsOnly("NONE");
        assertThat(body).doesNotContain("@example.com");

        as(me, get("/api/users/suggestions").queryParam("limit", "2")).andExpect(jsonPath("$.length()").value(2));
        as(me, get("/api/users/suggestions").queryParam("limit", "0")).andExpect(status().isBadRequest());
    }
}
