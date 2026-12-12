package com.example.backend.common.web;

import java.util.List;
import java.util.function.Function;

import org.springframework.data.domain.Page;

/**
 * One page of a list endpoint ({@code ?page=0&size=10}).
 * Mirrored by {@code PageApiResponse<T>} in {@code Valmax/src/services/api/api.types.ts}.
 *
 * @param items      this page's items
 * @param page       zero-based page index that was requested
 * @param size       requested page size
 * @param totalItems items across all pages (e.g. the "· 6" next to a section title)
 * @param hasMore    whether {@code page + 1} has items ("Show more")
 */
public record PageResponse<T>(List<T> items, int page, int size, long totalItems, boolean hasMore) {

    public static <E, T> PageResponse<T> of(Page<E> page, Function<? super E, ? extends T> mapper) {
        return new PageResponse<>(
                page.getContent().stream().<T>map(mapper).toList(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.hasNext());
    }
}
