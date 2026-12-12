package com.example.backend.user;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.UUID;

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
import com.example.backend.user.dto.UserResponse;

@Service
public class UserService {

    private static final String AVATAR_FOLDER = "avatars";
    /** Also capped by {@code spring.servlet.multipart.max-file-size}. */
    private static final long MAX_AVATAR_BYTES = 5L * 1024 * 1024;

    private final UserRepository users;
    private final FileStorage storage;

    public UserService(UserRepository users, FileStorage storage) {
        this.users = users;
        this.storage = storage;
    }

    @Transactional(readOnly = true)
    public UserResponse getProfile(UUID userId) {
        return UserResponse.from(findUser(userId));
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
