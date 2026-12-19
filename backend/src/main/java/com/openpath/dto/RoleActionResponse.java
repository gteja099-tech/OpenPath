package com.openpath.dto;

/**
 * Response returned when an authenticated user activates a role or switches active roles.
 * Includes a freshly signed JWT carrying the verified activeRole claim.
 */
public record RoleActionResponse(
        String message,
        String token,
        String tokenType,
        long expiresInMs,
        UserResponse user
) {
}
