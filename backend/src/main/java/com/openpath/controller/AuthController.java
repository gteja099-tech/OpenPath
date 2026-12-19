package com.openpath.controller;

import com.openpath.dto.ActivateRoleRequest;
import com.openpath.dto.AuthResponse;
import com.openpath.dto.LoginRequest;
import com.openpath.dto.RegisterActivateRoleRequest;
import com.openpath.dto.RegisterRequest;
import com.openpath.dto.RegisterResponse;
import com.openpath.dto.RoleActionResponse;
import com.openpath.dto.SwitchRoleRequest;
import com.openpath.dto.UserResponse;
import com.openpath.enums.Role;
import com.openpath.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Authentication endpoints implemented on Day 1.
 */
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "Register, login and read the signed-in user profile")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @Operation(summary = "Register a new account or activate an additional role on an existing account (public)")
    public ResponseEntity<RegisterResponse> register(@Valid @RequestBody RegisterRequest request) {
        RegisterResponse response = authService.register(request);
        HttpStatus status = response.existingAccountRoleActivated() ? HttpStatus.OK : HttpStatus.CREATED;
        return ResponseEntity.status(status).body(response);
    }

    @PostMapping("/register/activate-role")
    @Operation(summary = "Activate an additional role for an existing account directly from registration (public, password-verified)")
    public ResponseEntity<RegisterResponse> activateRoleFromRegistration(
            @Valid @RequestBody RegisterActivateRoleRequest request
    ) {
        return ResponseEntity.ok(authService.activateRoleForExistingAccount(request));
    }

    @PostMapping("/login")
    @Operation(summary = "Log in and receive a JWT (public)")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    @Operation(summary = "Get the profile, active role, and activated roles of the currently authenticated user")
    public UserResponse me(Authentication authentication, @AuthenticationPrincipal UserDetails userDetails) {
        return authService.getCurrentUser(userDetails.getUsername(), extractActiveRole(authentication));
    }

    @PostMapping("/roles/activate")
    @Operation(summary = "Activate an additional role on the signed-in account (REVIEWER requires an invitation code)")
    public RoleActionResponse activateRole(
            @Valid @RequestBody ActivateRoleRequest request,
            Authentication authentication,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return authService.activateRole(
                userDetails.getUsername(),
                extractActiveRole(authentication),
                request
        );
    }

    @PostMapping("/roles/switch")
    @Operation(summary = "Switch the active session role and issue a fresh signed JWT")
    public RoleActionResponse switchRole(
            @Valid @RequestBody SwitchRoleRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return authService.switchRole(userDetails.getUsername(), request);
    }

    private Role extractActiveRole(Authentication authentication) {
        if (authentication == null) {
            return null;
        }
        for (GrantedAuthority authority : authentication.getAuthorities()) {
            String value = authority.getAuthority();
            if (value != null && value.startsWith("ROLE_")) {
                try {
                    return Role.valueOf(value.substring(5));
                } catch (IllegalArgumentException ignored) {
                    // Ignore unrecognized authorities.
                }
            }
        }
        return null;
    }
}
