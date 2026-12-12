package com.example.backend.common.storage;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * {@code app.storage.*} settings.
 *
 * @param root directory for uploaded files (default {@code ./uploads}, git-ignored)
 */
@ConfigurationProperties(prefix = "app.storage")
public record StorageProperties(String root) {

    public StorageProperties {
        root = root == null || root.isBlank() ? "./uploads" : root;
    }
}
