package com.openpath.dto;

/**
 * Response body after registration or existing-account multi-role activation,
 * including a signed JWT so users enter their target role dashboard immediately.
 */
public record RegisterResponse(
        String message,
        String token,
        String tokenType,
        long expiresInMs,
        UserResponse user,
        boolean existingAccountRoleActivated
) {
    public RegisterResponse(
            String message,
            String token,
            String tokenType,
            long expiresInMs,
            UserResponse user
    ) {
        this(message, token, tokenType, expiresInMs, user, false);
    }
}
