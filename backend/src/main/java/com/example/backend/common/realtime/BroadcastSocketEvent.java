package com.example.backend.common.realtime;

import java.util.Map;

/**
 * A message for every connected app, sent once the current transaction commits ({@link RealtimeEventsRelay}).
 * Publish it with {@code ApplicationEventPublisher} from inside a transaction, like {@link UserSocketEvent}.
 *
 * @param type   the message's {@code type}, e.g. {@code DROP_SPAWNED}
 * @param fields the rest of the message, serialized as JSON
 */
public record BroadcastSocketEvent(String type, Map<String, Object> fields) {
}
