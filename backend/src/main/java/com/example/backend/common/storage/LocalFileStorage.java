package com.example.backend.common.storage;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.core.io.PathResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;

/**
 * Stores files on the server's disk under {@code app.storage.root}.
 * Keys are checked strictly ({@code folder/name.ext}, no {@code ..}) so a request can never
 * read or delete anything outside the storage directory.
 */
@Service
@EnableConfigurationProperties(StorageProperties.class)
public class LocalFileStorage implements FileStorage {

    /** {@code folder/name.ext}: lowercase folder, random name, short extension. */
    private static final Pattern KEY = Pattern.compile("^[a-z0-9-]+/[A-Za-z0-9-]+\\.[a-z0-9]{2,5}$");
    private static final Pattern FOLDER = Pattern.compile("^[a-z0-9-]+$");

    private final Path root;

    public LocalFileStorage(StorageProperties properties) {
        this.root = Path.of(properties.root()).toAbsolutePath().normalize();
    }

    @Override
    public String save(String folder, byte[] content, String extension) {
        if (!FOLDER.matcher(folder).matches()) {
            throw new IllegalArgumentException("Invalid storage folder: " + folder);
        }
        String key = folder + "/" + UUID.randomUUID() + "." + extension;
        Path target = resolve(key).orElseThrow();
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, content);
        } catch (IOException e) {
            throw new UncheckedIOException("Could not store " + key, e);
        }
        return key;
    }

    @Override
    public Optional<Resource> load(String key) {
        return resolve(key).filter(Files::isRegularFile).map(PathResource::new);
    }

    @Override
    public void delete(String key) {
        resolve(key).ifPresent(path -> {
            try {
                Files.deleteIfExists(path);
            } catch (IOException e) {
                throw new UncheckedIOException("Could not delete " + key, e);
            }
        });
    }

    private Optional<Path> resolve(String key) {
        if (key == null || !KEY.matcher(key).matches()) {
            return Optional.empty();
        }
        Path path = root.resolve(key).normalize();
        return path.startsWith(root) ? Optional.of(path) : Optional.empty();
    }
}
