package com.openpath.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Request body for switching the active role during an authenticated session.
 */
public record SwitchRoleRequest(
        @NotBlank(message = "Role is required.")
        String role
) {
}
