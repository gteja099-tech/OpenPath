package com.openpath.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Request body for activating an additional role on the authenticated account.
 * A single-use invitationCode is required when activating REVIEWER.
 */
public record ActivateRoleRequest(
        @NotBlank(message = "Role is required.")
        String role,
        String invitationCode
) {
}
