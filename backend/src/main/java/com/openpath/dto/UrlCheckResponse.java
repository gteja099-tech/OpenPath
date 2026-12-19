package com.openpath.dto;

import com.openpath.enums.LinkCheckStatus;

public record UrlCheckResponse(
        boolean safe,
        LinkCheckStatus status,
        int httpStatus,
        String message,
        String normalizedUrl,
        String videoExternalId
) {
}
