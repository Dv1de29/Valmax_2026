package com.example.backend.common.storage;

import java.time.Duration;

import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.common.error.NotFoundException;

/**
 * Serves uploaded files: {@code GET /api/files/avatars/<random>.jpg}. Public (no token):
 * names are random UUIDs, and images must load in plain {@code <Image>} components.
 * A file's name never changes its content (a new upload gets a new name), so it's
 * cached for a year.
 */
@RestController
@RequestMapping(FileController.BASE_PATH)
public class FileController {

    public static final String BASE_PATH = "/api/files";

    private final FileStorage storage;

    public FileController(FileStorage storage) {
        this.storage = storage;
    }

    /** Public URL path of a stored file, e.g. {@code /api/files/avatars/x.jpg}. */
    public static String pathFor(String key) {
        return BASE_PATH + "/" + key;
    }

    /** The storage key inside a path from {@link #pathFor}, or {@code null} if it isn't one. */
    public static String keyFromPath(String path) {
        String prefix = BASE_PATH + "/";
        return path != null && path.startsWith(prefix) ? path.substring(prefix.length()) : null;
    }

    @GetMapping("/{folder}/{filename:.+}")
    public ResponseEntity<Resource> get(@PathVariable String folder, @PathVariable String filename) {
        String key = folder + "/" + filename;
        Resource file = storage.load(key).orElseThrow(() -> new NotFoundException("File not found"));
        String extension = filename.substring(filename.lastIndexOf('.') + 1);
        MediaType type = ImageType.mediaTypeForExtension(extension).orElse(MediaType.APPLICATION_OCTET_STREAM);
        return ResponseEntity.ok()
                .contentType(type)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                .header("X-Content-Type-Options", "nosniff")
                .body(file);
    }
}
