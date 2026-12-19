package com.openpath.dto;

import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record LearningPathReorderRequest(
        @NotEmpty(message = "Provide at least one path item ID in order.")
        List<Long> orderedItemIds
) {
}
