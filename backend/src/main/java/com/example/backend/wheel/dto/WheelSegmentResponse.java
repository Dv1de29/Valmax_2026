package com.example.backend.wheel.dto;

import com.example.backend.prize.PrizeIcon;

/** One slice of the prize wheel. */
public record WheelSegmentResponse(String id, String label, PrizeIcon icon) {
}
