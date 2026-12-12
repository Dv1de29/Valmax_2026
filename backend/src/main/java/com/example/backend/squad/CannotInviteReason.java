package com.example.backend.squad;

/** Why a friend can't be invited to my squad right now. */
public enum CannotInviteReason {
    /** They're in a squad already (one squad per user). */
    IN_SQUAD,
    /** They already have a pending invite to my squad. */
    ALREADY_INVITED
}
