package com.example.backend.common.realtime;

import java.util.Collection;
import java.util.Map;
import java.util.UUID;

/**
 * A message for some users' apps, sent over their sockets once the current transaction commits
 * ({@link RealtimeEventsRelay}). Publish it with {@code ApplicationEventPublisher} from inside a
 * transaction: if the transaction rolls back, nobody hears about a change that didn't happen.
 *
 * @param type   the message's {@code type}, e.g. {@code BATTLE_STARTING}
 * @param fields the rest of the message, serialized as JSON
 */
public record UserSocketEvent(Collection<UUID> userIds, String type, Map<String, Object> fields) {
}
