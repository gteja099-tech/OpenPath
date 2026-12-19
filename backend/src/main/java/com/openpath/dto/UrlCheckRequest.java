package com.openpath.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UrlCheckRequest(
        @NotBlank(message = "URL is required.")
        @Size(max = 500)
        String url,
        boolean probeNetwork
) {
}
