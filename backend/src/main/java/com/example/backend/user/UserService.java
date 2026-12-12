package com.example.backend.user;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import com.example.backend.common.error.BadRequestException;
import com.example.backend.common.error.NotFoundException;
import com.example.backend.common.storage.FileController;
import com.example.backend.common.storage.FileStorage;
import com.example.backend.common.storage.ImageType;
import com.example.backend.friendship.FriendRelationship;
import com.example.backend.friendship.Friendship;
import com.example.backend.friendship.FriendshipRepository;
import com.example.backend.user.dto.UserResponse;
import com.example.backend.user.dto.UserSearchResultResponse;
import com.example.backend.user.dto.UserSummaryResponse;

@Service
public class UserService {

    private static final String AVATAR_FOLDER = "avatars";
    /** Also capped by {@code spring.servlet.multipart.max-file-size}. */
    private static final long MAX_AVATAR_BYTES = 5L * 1024 * 1024;

    private final UserRepository users;
    private final FriendshipRepository friendships;
    private final FileStorage storage;

    public UserService(UserRepository users, FriendshipRepository friendships, FileStorage storage) {
        this.users = users;
        this.friendships = friendships;
        this.storage = storage;
    }

    @Transactional(readOnly = true)
    public UserResponse getProfile(UUID userId) {
        return UserResponse.from(findUser(userId));
    }

    /**
     * Up to {@code limit} other users whose username or name contains {@code query}
     * (case-insensitive, a leading {@code @} ignored), each with how they relate to {@code me}.
     * A blank query returns nothing.
     */
    @Transactional(readOnly = true)
    public List<UserSearchResultResponse> search(UUID me, String query, int limit) {
        String text = query == null ? "" : query.trim().replaceFirst("^@", "").toLowerCase(Locale.ROOT);
        if (text.isEmpty()) {
            return List.of();
        }
        String escaped = escapeLike(text);
        List<User> found = users.search(me, "%" + escaped + "%", escaped + "%", PageRequest.of(0, limit));
        if (found.isEmpty()) {
            return List.of();
        }

        Map<UUID, Friendship> friendshipByUser = friendships
                .findBetween(me, found.stream().map(User::getId).toList()).stream()
                .collect(Collectors.toMap(friendship -> friendship.otherUser(me).getId(), Function.identity()));
        return found.stream()
                .map(user -> new UserSearchResultResponse(
                        UserSummaryResponse.from(user),
                        FriendRelationship.of(friendshipByUser.get(user.getId()), me)))
                .toList();
    }

    /**
     * Up to {@code limit} random people {@code me} could add (not friends, no pending request).
     * Random for now; later this can rank by mutual friends or festival activity.
     */
    @Transactional(readOnly = true)
    public List<UserSearchResultResponse> suggestions(UUID me, int limit) {
        List<UUID> candidates = new ArrayList<>(users.findSuggestionCandidateIds(me));
        Collections.shuffle(candidates);
        List<UUID> picked = candidates.subList(0, Math.min(limit, candidates.size()));

        Map<UUID, User> byId = users.findAllById(picked).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        return picked.stream()
                .map(byId::get)
                .filter(Objects::nonNull)
                .map(user -> new UserSearchResultResponse(UserSummaryResponse.from(user), FriendRelationship.NONE))
                .toList();
    }

    /** Makes {@code %} and {@code _} (common in usernames) match literally in a LIKE pattern. */
    private static String escapeLike(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    /**
     * Stores a new profile photo (JPEG, PNG or WebP, max 5 MB) and points the user at it.
     * The previous photo file is deleted once the change is committed.
     */
    @Transactional
    public UserResponse updateAvatar(UUID userId, MultipartFile file) {
        User user = findUser(userId);
        byte[] content = readAvatar(file);
        ImageType type = ImageType.detect(content)
                .orElseThrow(() -> new BadRequestException("Use a JPEG, PNG or WebP image."));

        String newKey = storage.save(AVATAR_FOLDER, content, type.extension());
        String oldKey = FileController.keyFromPath(user.getAvatarUrl());
        user.setAvatarUrl(FileController.pathFor(newKey));
        deleteAfterCommit(oldKey, newKey);
        return UserResponse.from(user);
    }

    /** Removes the profile photo (the app then shows initials). */
    @Transactional
    public UserResponse removeAvatar(UUID userId) {
        User user = findUser(userId);
        String oldKey = FileController.keyFromPath(user.getAvatarUrl());
        user.setAvatarUrl(null);
        deleteAfterCommit(oldKey, null);
        return UserResponse.from(user);
    }

    private User findUser(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("User", userId));
    }

    private static byte[] readAvatar(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Choose a photo to upload.");
        }
        if (file.getSize() > MAX_AVATAR_BYTES) {
            throw new BadRequestException("Photo must be 5 MB or smaller.");
        }
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read upload", e);
        }
    }

    /**
     * On commit, deletes {@code oldKey} (the replaced photo); on rollback, deletes {@code newKey}
     * (the file saved for a change that didn't happen). Either may be {@code null}.
     */
    private void deleteAfterCommit(String oldKey, String newKey) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                String orphan = status == STATUS_COMMITTED ? oldKey : newKey;
                if (orphan != null) {
                    storage.delete(orphan);
                }
            }
        });
    }
}
