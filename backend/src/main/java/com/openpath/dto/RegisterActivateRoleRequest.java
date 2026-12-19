package com.openpath.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Request body sent to POST /api/auth/register/activate-role when an existing user
 * unlocks another role directly from the registration page using their current password.
 */
public record RegisterActivateRoleRequest(
        @NotBlank(message = "Email is required.")
        @Email(message = "Please enter a valid email address.")
        @Size(max = 150, message = "Email must be at most 150 characters.")
        String email,

        @NotBlank(message = "Password is required.")
        @Size(min = 1, max = 72, message = "Password must be at most 72 characters.")
        String password,

        @NotBlank(message = "Role is required.")
        @Pattern(
                regexp = "LEARNER|CONTRIBUTOR|REVIEWER",
                message = "Role must be LEARNER, CONTRIBUTOR, or REVIEWER."
        )
        String role,

        @Size(max = 200, message = "Invitation code must be at most 200 characters.")
        String invitationCode
) {
}
