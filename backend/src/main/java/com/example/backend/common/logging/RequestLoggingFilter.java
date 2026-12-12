package com.example.backend.common.logging;

import java.io.IOException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Logs one line per HTTP request, in the same format as the app's request logs:
 *
 * <pre>
 * [REQUEST/ GET]: /api/users/me Status: 200 (12 ms)
 * [REQUEST/ POST]: /api/auth/login Status: 401 (95 ms)
 * </pre>
 *
 * Runs before Spring Security, so rejected requests (401/403) are logged too. Query strings
 * are left out so tokens or personal data in URLs never reach the logs. Turn it off with
 * {@code app.request-logging.enabled=false}.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@ConditionalOnProperty(name = "app.request-logging.enabled", havingValue = "true", matchIfMissing = true)
public class RequestLoggingFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger("request");

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        // The H2 console loads dozens of assets per page; logging them is noise.
        return request.getRequestURI().startsWith("/h2-console");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long startedAt = System.nanoTime();
        try {
            chain.doFilter(request, response);
            logLine(request, String.valueOf(response.getStatus()), startedAt, response.getStatus() >= 500);
        } catch (IOException | ServletException | RuntimeException ex) {
            // Normally GlobalExceptionHandler answers first; this is for errors it never saw.
            logLine(request, "500 " + ex.getClass().getSimpleName(), startedAt, true);
            throw ex;
        }
    }

    private static void logLine(HttpServletRequest request, String status, long startedAt, boolean isError) {
        long elapsedMs = (System.nanoTime() - startedAt) / 1_000_000;
        String line = "[REQUEST/ " + request.getMethod() + "]: " + request.getRequestURI()
                + " Status: " + status + " (" + elapsedMs + " ms)";
        if (isError) {
            log.warn(line);
        } else {
            log.info(line);
        }
    }
}
