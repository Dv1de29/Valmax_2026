package com.example.backend.common.realtime;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import com.example.backend.auth.TokenService;
import com.example.backend.organization.Organization;
import com.example.backend.organization.OrganizationRepository;
import com.example.backend.task.ActivityTask;
import com.example.backend.task.ActivityTaskRepository;
import com.example.backend.task.ActivityTaskService;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** The app's socket on a real server: auth by message, then TASK_COMPLETED when staff confirm an activity. */
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT, properties =
        "spring.datasource.url=jdbc:h2:mem:socket-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
class TaskSocketTests {

    @LocalServerPort
    private int port;

    @Autowired
    private UserRepository users;

    @Autowired
    private OrganizationRepository organizations;

    @Autowired
    private ActivityTaskRepository activities;

    @Autowired
    private ActivityTaskService activityService;

    @Autowired
    private TokenService tokens;

    @Autowired
    private UserSocketHandler sockets;

    @Autowired
    private JsonMapper json;

    /** Collects what the server sends, and how the socket closed. */
    private static final class Inbox extends TextWebSocketHandler {
        final BlockingQueue<String> messages = new LinkedBlockingQueue<>();
        final CompletableFuture<CloseStatus> closed = new CompletableFuture<>();

        @Override
        protected void handleTextMessage(WebSocketSession session, TextMessage message) {
            messages.add(message.getPayload());
        }

        @Override
        public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
            closed.complete(status);
        }
    }

    private WebSocketSession connect(Inbox inbox) throws Exception {
        return new StandardWebSocketClient().execute(inbox, "ws://localhost:" + port + "/ws").get(5, TimeUnit.SECONDS);
    }

    private JsonNode next(Inbox inbox) throws InterruptedException {
        String message = inbox.messages.poll(5, TimeUnit.SECONDS);
        assertThat(message).as("a message from the server").isNotNull();
        return json.readTree(message);
    }

    @Test
    void playerHearsTheirActivityConfirmed() throws Exception {
        Organization organizers = organizations.save(new Organization("Socket Organizers"));
        User player = users.save(new User("sock.player@example.com", "sock.player", "hash", "Player"));
        User staff = new User("sock.staff@example.com", "sock.staff", "hash", "Staff");
        staff.setOrganization(organizers);
        users.save(staff);
        ActivityTask dance = activities.save(new ActivityTask("Socket dance", 80, organizers));

        Inbox inbox = new Inbox();
        WebSocketSession socket = connect(inbox);
        socket.sendMessage(new TextMessage("{\"type\":\"auth\",\"token\":\""
                + tokens.issueAccessToken(player, Instant.now()).value() + "\"}"));
        assertThat(next(inbox).path("type").asString()).isEqualTo("ready");
        assertThat(sockets.openSockets(player.getId())).isEqualTo(1);

        var claim = activityService.start(player.getId(), dance.getId());
        activityService.confirm(staff.getId(), claim.claimCode());

        JsonNode event = next(inbox);
        assertThat(event.path("type").asString()).isEqualTo("TASK_COMPLETED");
        assertThat(event.path("result").path("sessionId").asString()).isEqualTo(claim.sessionId().toString());
        assertThat(event.path("result").path("title").asString()).isEqualTo("Socket dance");
        assertThat(event.path("result").path("xpEarned").asInt()).isEqualTo(80);

        socket.close();
        // Closing forgets the socket.
        for (int i = 0; i < 50 && sockets.openSockets(player.getId()) > 0; i++) {
            Thread.sleep(20);
        }
        assertThat(sockets.openSockets(player.getId())).isZero();
    }

    @Test
    void aBadTokenClosesTheSocket() throws Exception {
        Inbox inbox = new Inbox();
        WebSocketSession socket = connect(inbox);
        socket.sendMessage(new TextMessage("{\"type\":\"auth\",\"token\":\"not-a-jwt\"}"));

        assertThat(inbox.closed.get(5, TimeUnit.SECONDS).getCode()).isEqualTo(CloseStatus.POLICY_VIOLATION.getCode());
    }
}
