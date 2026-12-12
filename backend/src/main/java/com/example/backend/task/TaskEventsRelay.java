package com.example.backend.task;

import java.util.Map;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.example.backend.common.realtime.UserSocketHandler;

/**
 * Tells the player's app about task events over its socket, only after the transaction commits:
 * the app may fetch the session right away, and must never hear "completed" for a change that
 * then rolled back.
 */
@Component
class TaskEventsRelay {

    /** Socket message type for {@link TaskCompletedEvent}: {@code {"type":"TASK_COMPLETED","result":{…}}}. */
    static final String TASK_COMPLETED = "TASK_COMPLETED";

    private final UserSocketHandler sockets;

    TaskEventsRelay(UserSocketHandler sockets) {
        this.sockets = sockets;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void onTaskCompleted(TaskCompletedEvent event) {
        sockets.sendToUser(event.userId(), TASK_COMPLETED, Map.of("result", event.result()));
    }
}
