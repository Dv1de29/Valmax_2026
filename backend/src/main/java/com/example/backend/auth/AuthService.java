package com.example.backend.auth;

import java.time.Instant;
import java.util.Locale;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.auth.dto.AuthResponse;
import com.example.backend.auth.dto.LoginRequest;
import com.example.backend.auth.dto.RegisterRequest;
import com.example.backend.common.error.ApiException;
import com.example.backend.common.error.ConflictException;
import com.example.backend.common.error.UnauthorizedException;
import com.example.backend.user.User;
import com.example.backend.user.UserRepository;
import com.example.backend.user.UserRole;
import com.example.backend.user.dto.UserResponse;

/**
 * Register, log in, refresh and log out.
 *
 * <p>Refresh tokens rotate: each refresh revokes the used token and issues a new one.
 * Presenting an already-revoked token means it was copied, so every session of that
 * user is revoked (refresh token reuse detection).
 */
@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private static final String INVALID_CREDENTIALS_MESSAGE = "Email or password is incorrect.";
    private static final String INVALID_REFRESH_MESSAGE = "Your session has expired. Please log in again.";

    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final TokenService tokens;
    private final PasswordEncoder passwordEncoder;
    /** Compared against when the email is unknown, so both cases take the same time. */
    private final String dummyPasswordHash;

    public AuthService(
            UserRepository users,
            RefreshTokenRepository refreshTokens,
            TokenService tokens,
            PasswordEncoder passwordEncoder) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.tokens = tokens;
        this.passwordEncoder = passwordEncoder;
        this.dummyPasswordHash = passwordEncoder.encode("timing-equalizer");
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String username = request.username().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmail(email)) {
            throw new ConflictException("email_taken", "An account with this email already exists.");
        }
        if (users.existsByUsername(username)) {
            throw new ConflictException("username_taken", "This username is taken.");
        }
        User user = users.save(new User(
                email, username, passwordEncoder.encode(request.password()), request.displayName().trim()));
        return issueSession(user);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        User user = users.findByEmail(email).orElse(null);
        String hash = user != null ? user.getPasswordHash() : dummyPasswordHash;
        boolean passwordMatches = passwordEncoder.matches(request.password(), hash);
        if (user == null || !passwordMatches) {
            throw new UnauthorizedException("invalid_credentials", INVALID_CREDENTIALS_MESSAGE);
        }
        return issueSession(user);
    }

    /**
     * Admin-panel login: verifies the email belongs to an {@link UserRole#ADMIN} account
     * before checking the password, so non-admin emails always receive a clear 403 error.
     */
    @Transactional
    public AuthResponse adminLogin(LoginRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        User user = users.findByEmail(email).orElse(null);
        if (user == null || user.getRole() != UserRole.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "not_admin", "This account is not an admin account.");
        }
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("invalid_credentials", INVALID_CREDENTIALS_MESSAGE);
        }
        return issueSession(user);
    }

    /** The 401 must not roll back the reuse-detection revocation, hence {@code noRollbackFor}. */
    @Transactional(noRollbackFor = UnauthorizedException.class)
    public AuthResponse refresh(String rawRefreshToken) {
        Instant now = Instant.now();
        RefreshToken token = refreshTokens.findByTokenHash(TokenService.hash(rawRefreshToken))
                .orElseThrow(AuthService::invalidRefreshToken);
        User user = token.getUser();

        if (token.getRevokedAt() != null) {
            log.warn("Revoked refresh token reused for user {}; revoking all their sessions", user.getId());
            refreshTokens.revokeAllForUser(user.getId(), now);
            throw invalidRefreshToken();
        }
        if (!token.isActive(now)) {
            throw invalidRefreshToken();
        }

        token.revoke(now);
        return issueSession(user);
    }

    /** Ends one device's session. Unknown or already revoked tokens are ignored. */
    @Transactional
    public void logout(String rawRefreshToken) {
        refreshTokens.findByTokenHash(TokenService.hash(rawRefreshToken))
                .ifPresent(token -> token.revoke(Instant.now()));
    }

    private AuthResponse issueSession(User user) {
        Instant now = Instant.now();
        TokenService.IssuedToken access = tokens.issueAccessToken(user, now);
        TokenService.IssuedToken refresh = tokens.issueRefreshToken(user, now);
        return new AuthResponse(access.value(), access.expiresAt(), refresh.value(), UserResponse.from(user));
    }

    private static UnauthorizedException invalidRefreshToken() {
        return new UnauthorizedException("invalid_refresh_token", INVALID_REFRESH_MESSAGE);
    }
}
