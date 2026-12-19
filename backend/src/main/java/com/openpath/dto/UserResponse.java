package com.openpath.dto;

import com.openpath.enums.Role;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Safe user information returned to the frontend.
 * "role" and "activeRole" represent the currently active session role;
 * "roles" lists every role activated on this account.
 */
public record UserResponse(
        Long id,
        String name,
        String email,
        Role role,
        Role activeRole,
        List<Role> roles,
        String preferredLanguage,
        LocalDateTime createdAt
) {
}
