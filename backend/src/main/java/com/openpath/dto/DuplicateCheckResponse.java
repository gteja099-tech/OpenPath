package com.openpath.dto;

import com.openpath.enums.ResourceStatus;

import java.util.List;

public record DuplicateCheckResponse(
        boolean duplicateFound,
        String normalizedUrl,
        String videoExternalId,
        List<DuplicateMatch> matches
) {
    public record DuplicateMatch(
            Long id,
            String title,
            String contributorName,
            ResourceStatus status,
            boolean published
    ) {
    }
}
