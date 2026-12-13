package com.example.backend.common.realtime;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import com.example.backend.auth.TokenService;
import com.example.backend.friendship.FriendshipService;
import com.example.backend.squad.SquadService;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Friend and squad events reach the affected player's socket: requests and invites, being removed or kicked. */
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT, properties =
        "spring.datasource.url=jdbc:h2:mem:social-socket-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
class SocialSocketTests {

    @LocalServerPort
    private int port;

    @Autowired
    private UserRepository users;

    @Autowired
    private FriendshipService friendships;

    @Autowired
    private SquadService squads;

    @Autowired
    private TokenService tokens;

    @Autowired
    private JsonMapper json;

    private static final class Inbox extends TextWebSocketHandler {
        final BlockingQueue<String> messages = new LinkedBlockingQueue<>();

        @Override
        protected void handleTextMessage(WebSocketSession session, TextMessage message) {
            messages.add(message.getPayload());
        }
    }

    private JsonNode next(Inbox inbox) throws InterruptedException {
        String message = inbox.messages.poll(5, TimeUnit.SECONDS);
        assertThat(message).as("a message from the server").isNotNull();
        return json.readTree(message);
    }

    private Inbox listenAs(User user) throws Exception {
        Inbox inbox = new Inbox();
        WebSocketSession socket = new StandardWebSocketClient()
                .execute(inbox, "ws://localhost:" + port + "/ws").get(5, TimeUnit.SECONDS);
        socket.sendMessage(new TextMessage("{\"type\":\"auth\",\"token\":\""
                + tokens.issueAccessToken(user, Instant.now()).value() + "\"}"));
        assertThat(next(inbox).path("type").asString()).isEqualTo("ready");
        return inbox;
    }

    @Test
    void playerHearsRequestsInvitesAndRemovals() throws Exception {
        User alice = users.save(new User("social.alice@example.com", "social.alice", "hash", "Alice"));
        User bob = users.save(new User("social.bob@example.com", "social.bob", "hash", "Bob"));
        Inbox bobInbox = listenAs(bob);

        var request = friendships.sendRequest(alice.getId(), bob.getId());
        JsonNode friendRequest = next(bobInbox);
        assertThat(friendRequest.path("type").asString()).isEqualTo(FriendshipService.FRIEND_REQUEST);
        assertThat(friendRequest.path("from").path("username").asString()).isEqualTo("social.alice");

        friendships.accept(bob.getId(), request.id());
        var squad = squads.create(alice.getId(), "Social Squad");
        var invite = squads.invite(alice.getId(), bob.getId());
        JsonNode squadInvite = next(bobInbox);
        assertThat(squadInvite.path("type").asString()).isEqualTo(SquadService.SQUAD_INVITE);
        assertThat(squadInvite.path("invite").path("squadName").asString()).isEqualTo("Social Squad");
        assertThat(squadInvite.path("invite").path("invitedBy").path("username").asString()).isEqualTo("social.alice");

        squads.acceptInvite(bob.getId(), invite.id());
        squads.removeMember(alice.getId(), bob.getId());
        JsonNode kicked = next(bobInbox);
        assertThat(kicked.path("type").asString()).isEqualTo(SquadService.SQUAD_KICKED);
        assertThat(kicked.path("squadName").asString()).isEqualTo("Social Squad");
        assertThat(kicked.path("by").path("displayName").asString()).isEqualTo("Alice");

        squads.join(bob.getId(), squad.joinCode());
        squads.delete(alice.getId());
        JsonNode deleted = next(bobInbox);
        assertThat(deleted.path("type").asString()).isEqualTo(SquadService.SQUAD_DELETED);
        assertThat(deleted.path("squadName").asString()).isEqualTo("Social Squad");

        friendships.removeFriend(alice.getId(), bob.getId());
        JsonNode removed = next(bobInbox);
        assertThat(removed.path("type").asString()).isEqualTo(FriendshipService.FRIEND_REMOVED);
        assertThat(removed.path("by").path("username").asString()).isEqualTo("social.alice");
        assertThat(bobInbox.messages).isEmpty();
    }
}
