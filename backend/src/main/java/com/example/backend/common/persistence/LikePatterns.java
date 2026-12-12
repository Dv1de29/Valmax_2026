package com.example.backend.common.persistence;

import java.util.Locale;

/**
 * Builds JPQL {@code LIKE} patterns from user text. Use with {@code escape '\'} in the query, so
 * {@code %} and {@code _} (common in usernames) match literally.
 */
public final class LikePatterns {

    private LikePatterns() {
    }

    /** Search text normalized for matching: trimmed, a leading {@code @} dropped, lowercase. */
    public static String normalize(String text) {
        return text == null ? "" : text.trim().replaceFirst("^@", "").toLowerCase(Locale.ROOT);
    }

    /** {@code %text%}, escaped; {@code %} (match everything) for blank text. */
    public static String contains(String normalizedText) {
        return "%" + escape(normalizedText) + "%";
    }

    /** {@code text%}, escaped. */
    public static String startsWith(String normalizedText) {
        return escape(normalizedText) + "%";
    }

    private static String escape(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
