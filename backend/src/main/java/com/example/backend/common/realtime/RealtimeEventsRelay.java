package com.example.backend.common.realtime;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/** Delivers {@link UserSocketEvent}s after the transaction that published them commits. */
@Component
class RealtimeEventsRelay {

    private final UserSocketHandler sockets;

    RealtimeEventsRelay(UserSocketHandler sockets) {
        this.sockets = sockets;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void onUserSocketEvent(UserSocketEvent event) {
        event.userIds().forEach(userId -> sockets.sendToUser(userId, event.type(), event.fields()));
    }
}
