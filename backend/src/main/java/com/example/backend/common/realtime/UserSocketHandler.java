package com.example.backend.common.realtime;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/**
 * The app's live connection ({@code /ws}). Protocol, JSON text frames:
 * <ol>
 *   <li>app → {@code {"type":"auth","token":"<access token>"}} as the first message (no token in the URL,
 *       so it never lands in logs); a bad token closes the socket with 1008 (policy violation)</li>
 *   <li>server → {@code {"type":"ready"}}</li>
 *   <li>server → events, e.g. {@code {"type":"TASK_COMPLETED","result":{…}}} (see {@link #sendToUser})</li>
 * </ol>
 * Sockets are kept per user (every device of theirs gets each event), in memory: fine for one backend
 * instance; several would need a broker (e.g. Redis) to reach a socket held by another instance.
 * A socket stays authenticated after its access token expires; the app reconnects with a fresh token
 * whenever it reconnects anyway.
 */
@Component
public class UserSocketHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(UserSocketHandler.class);
    private static final int SEND_TIME_LIMIT_MS = 5_000;
    private static final int BUFFER_LIMIT_BYTES = 64 * 1024;

    private final JwtDecoder jwtDecoder;
    private final JsonMapper json;
    private final Map<UUID, Set<WebSocketSession>> socketsByUser = new ConcurrentHashMap<>();
    /** Socket id → its user, once it authenticated. */
    private final Map<String, UUID> userBySocket = new ConcurrentHashMap<>();

    public UserSocketHandler(JwtDecoder jwtDecoder, JsonMapper json) {
        this.jwtDecoder = jwtDecoder;
        this.json = json;
    }

    private record ClientMessage(String type, String token) {
    }

    @Override
    protected void handleTextMessage(WebSocketSession socket, TextMessage message) throws IOException {
        ClientMessage incoming;
        try {
            incoming = json.readValue(message.getPayload(), ClientMessage.class);
        } catch (JacksonException e) {
            return; // not ours; ignore
        }
        if (!"auth".equals(incoming.type()) || userBySocket.containsKey(socket.getId())) {
            return;
        }
        UUID userId;
        try {
            userId = UUID.fromString(jwtDecoder.decode(incoming.token()).getSubject());
        } catch (JwtException | IllegalArgumentException | NullPointerException e) {
            socket.close(CloseStatus.POLICY_VIOLATION.withReason("invalid token"));
            return;
        }
        // Thread-safe sends: events for one user can come from several requests at once.
        WebSocketSession safe = new ConcurrentWebSocketSessionDecorator(socket, SEND_TIME_LIMIT_MS, BUFFER_LIMIT_BYTES);
        userBySocket.put(socket.getId(), userId);
        socketsByUser.computeIfAbsent(userId, id -> ConcurrentHashMap.newKeySet()).add(safe);
        safe.sendMessage(new TextMessage("{\"type\":\"ready\"}"));
    }

    @Override
    public void afterConnectionClosed(WebSocketSession socket, CloseStatus status) {
        UUID userId = userBySocket.remove(socket.getId());
        if (userId == null) {
            return;
        }
        socketsByUser.computeIfPresent(userId, (id, sockets) -> {
            sockets.removeIf(open -> open.getId().equals(socket.getId()));
            return sockets.isEmpty() ? null : sockets;
        });
    }

    /** Sends {@code {"type": type, ...fields}} to every open socket of the user; no-op if none. */
    public void sendToUser(UUID userId, String type, Map<String, Object> fields) {
        Set<WebSocketSession> sockets = socketsByUser.get(userId);
        if (sockets == null || sockets.isEmpty()) {
            return;
        }
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("type", type);
        payload.putAll(fields);
        TextMessage message = new TextMessage(json.writeValueAsString(payload));
        for (WebSocketSession socket : sockets) {
            try {
                socket.sendMessage(message);
            } catch (IOException | IllegalStateException e) {
                log.warn("Couldn't send {} to user {}: {}", type, userId, e.getMessage());
            }
        }
    }

    /** How many sockets a user has open (tests, diagnostics). */
    /** Sends {@code {type, ...fields}} to every signed-in app that is connected (e.g. a new hidden package). */
    public void sendToEveryone(String type, Map<String, Object> fields) {
        socketsByUser.keySet().forEach(userId -> sendToUser(userId, type, fields));
    }

    public int openSockets(UUID userId) {
        Set<WebSocketSession> sockets = socketsByUser.get(userId);
        return sockets == null ? 0 : sockets.size();
    }
}
