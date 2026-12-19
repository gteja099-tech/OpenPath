package com.openpath.dto;

import jakarta.validation.constraints.Min;

/**
 * Request body for saving video playback resume position and explicit manual completion.
 */
public record VideoProgressRequest(
        @Min(value = 0, message = "Position cannot be negative.")
        int lastPositionSeconds,

        @Min(value = 0, message = "Duration cannot be negative.")
        int durationSeconds,

        Boolean manuallyCompleted
) {
}
