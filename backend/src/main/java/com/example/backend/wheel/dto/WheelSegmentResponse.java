package com.example.backend.wheel.dto;

import com.example.backend.wheel.WheelIcon;

/** One slice of the prize wheel. */
public record WheelSegmentResponse(String id, String label, WheelIcon icon) {
}
