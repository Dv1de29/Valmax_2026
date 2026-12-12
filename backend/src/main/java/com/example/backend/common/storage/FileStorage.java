package com.example.backend.common.storage;

import java.util.Optional;

import org.springframework.core.io.Resource;

/**
 * Where uploaded files live. Keys look like {@code avatars/3f2a….jpg}.
 *
 * <p>{@link LocalFileStorage} writes to disk ({@code app.storage.root}). To move to cloud
 * storage (Cloudflare R2, GCS, S3), add another implementation; callers don't change.
 */
public interface FileStorage {

    /** Saves {@code content} under a new random name in {@code folder}; returns its key. */
    String save(String folder, byte[] content, String extension);

    /** The file for {@code key}, or empty if it doesn't exist (or the key is invalid). */
    Optional<Resource> load(String key);

    /** Removes the file; does nothing if it's already gone. */
    void delete(String key);
}
