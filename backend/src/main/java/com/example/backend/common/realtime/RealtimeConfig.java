package com.example.backend.common.realtime;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

/**
 * Registers the app's live connection at {@code /ws} (plain WebSocket, JSON frames; see
 * {@link UserSocketHandler}). The handshake itself is public in {@code SecurityConfig}: the socket
 * authenticates with its first message instead (no token in the URL, where it could end up in logs).
 */
@Configuration
@EnableWebSocket
public class RealtimeConfig implements WebSocketConfigurer {

    public static final String PATH = "/ws";

    private final UserSocketHandler handler;

    public RealtimeConfig(UserSocketHandler handler) {
        this.handler = handler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        // Any origin: no cookies are involved, the socket authenticates with a token message.
        registry.addHandler(handler, PATH).setAllowedOriginPatterns("*");
    }
}
