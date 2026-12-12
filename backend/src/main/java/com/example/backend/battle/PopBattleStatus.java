package com.example.backend.battle;

/** Where a pop battle stands. */
public enum PopBattleStatus {
    /** Hosted: the host's phone shows the join QR until someone scans it (or it expires). */
    WAITING,
    /** Both players are in: countdown, then tapping until someone reaches the target or time runs out. */
    RUNNING,
    /** Decided: a winner, or a draw ({@code winner} empty). */
    FINISHED,
    /** The host cancelled it (or hosted another) before anyone joined. */
    CANCELLED
}
