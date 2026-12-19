package com.openpath.service;

import com.openpath.dto.ActivateRoleRequest;
import com.openpath.dto.AuthResponse;
import com.openpath.dto.LoginRequest;
import com.openpath.dto.RegisterActivateRoleRequest;
import com.openpath.dto.RegisterRequest;
import com.openpath.dto.RegisterResponse;
import com.openpath.dto.RoleActionResponse;
import com.openpath.dto.SwitchRoleRequest;
import com.openpath.dto.UserResponse;
import com.openpath.entity.ReviewerInvitationCode;
import com.openpath.entity.User;
import com.openpath.enums.Role;
import com.openpath.exception.BusinessRuleException;
import com.openpath.exception.ConflictException;
import com.openpath.exception.ForbiddenOperationException;
import com.openpath.repository.UserRepository;
import com.openpath.repository.UserRoleRepository;
import com.openpath.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Optional;

/**
 * Business logic for registration, login and reading the current profile.
 *
 * Controller -> Service -> Repository -> MySQL
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final UserRoleRepository userRoleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final ReviewerInvitationService reviewerInvitationService;
    private final AuthRateLimitService authRateLimitService;

    public AuthService(
            UserRepository userRepository,
            UserRoleRepository userRoleRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            ReviewerInvitationService reviewerInvitationService,
            AuthRateLimitService authRateLimitService
    ) {
        this.userRepository = userRepository;
        this.userRoleRepository = userRoleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.reviewerInvitationService = reviewerInvitationService;
        this.authRateLimitService = authRateLimitService;
    }

    /**
     * Registers a new account or activates an additional role on an existing account
     * after verifying account ownership with the user's current password.
     */
    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        Role requestedRole = resolveRole(request.role());

        Optional<User> existingOptional = userRepository.findWithLockByEmail(email);
        if (existingOptional.isPresent()) {
            return activateRoleOnExistingAccount(
                    existingOptional.get(),
                    request.password(),
                    requestedRole,
                    request.invitationCode()
            );
        }

        ReviewerInvitationCode invitation = null;
        if (requestedRole == Role.REVIEWER) {
            invitation = reviewerInvitationService.validateForRegistration(request.invitationCode());
        }

        User user = new User();
        user.setName(request.name().trim());
        user.setEmail(email);

        // Hash the password with BCrypt before saving. The plain password is never stored.
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(requestedRole);

        String preferredLanguage = request.preferredLanguage();
        if (preferredLanguage == null || preferredLanguage.isBlank()) {
            preferredLanguage = "English";
        }
        user.setPreferredLanguage(preferredLanguage.trim());

        User savedUser = userRepository.save(user);

        // Consume the invitation only after the account was saved successfully.
        // If anything above throws, the transaction rolls back and the code stays usable.
        if (invitation != null) {
            reviewerInvitationService.markUsed(invitation, savedUser);
        }

        // Issue a JWT immediately so the user does not have to log in again after registering.
        String token = jwtService.generateToken(savedUser, requestedRole);

        return new RegisterResponse(
                "Account created successfully. Welcome to OpenPath!",
                token,
                "Bearer",
                jwtService.getExpirationMs(),
                toUserResponse(savedUser, requestedRole),
                false
        );
    }

    /**
     * Allows an existing user to activate another role directly from the registration page
     * using only email, current password, requested role, and optional reviewer invitation code.
     */
    @Transactional
    public RegisterResponse activateRoleForExistingAccount(RegisterActivateRoleRequest request) {
        String email = normalizeEmail(request.email());
        Role requestedRole = resolveRoleStrict(request.role());
        authRateLimitService.checkAllowed(email);

        Optional<User> existingOptional = userRepository.findWithLockByEmail(email);
        if (existingOptional.isEmpty()) {
            authRateLimitService.recordFailure(email);
            throw new BadCredentialsException("Invalid email or password.");
        }

        return activateRoleOnExistingAccount(
                existingOptional.get(),
                request.password(),
                requestedRole,
                request.invitationCode()
        );
    }

    /**
     * Verifies password first, prevents duplicate role assignments, validates Reviewer codes,
     * preserves existing profile fields/roles/data, and returns a JWT pinned to the activated role.
     */
    private RegisterResponse activateRoleOnExistingAccount(
            User existingUser,
            String rawPassword,
            Role requestedRole,
            String invitationCode
    ) {
        String email = existingUser.getEmail();
        authRateLimitService.checkAllowed(email);

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, rawPassword)
            );
            authRateLimitService.clearFailures(email);
        } catch (AuthenticationException exception) {
            authRateLimitService.recordFailure(email);
            throw new BadCredentialsException("Invalid email or password.");
        }

        if (userRoleRepository.existsByUserIdAndRole(existingUser.getId(), requestedRole)
                || existingUser.hasRole(requestedRole)) {
            throw new ConflictException("You are already registered for this role.");
        }

        ReviewerInvitationCode invitation = null;
        if (requestedRole == Role.REVIEWER) {
            invitation = reviewerInvitationService.validateForRegistration(invitationCode);
        }

        // Preserve existing profile name, preferred language, password hash, and existing roles.
        existingUser.addRole(requestedRole);
        User savedUser = userRepository.saveAndFlush(existingUser);

        if (invitation != null) {
            reviewerInvitationService.markUsed(invitation, savedUser);
        }

        String updatedToken = jwtService.generateToken(savedUser, requestedRole);

        return new RegisterResponse(
                formatRoleLabel(requestedRole) + " role activated successfully. You can now switch between your roles.",
                updatedToken,
                "Bearer",
                jwtService.getExpirationMs(),
                toUserResponse(savedUser, requestedRole),
                true
        );
    }

    /**
     * Accepts only the three public roles. A missing role keeps the old behaviour
     * (LEARNER) so existing API clients continue to work.
     */
    private Role resolveRole(String rawRole) {
        if (rawRole == null || rawRole.isBlank()) {
            return Role.LEARNER;
        }

        return switch (rawRole.trim().toUpperCase(Locale.ROOT)) {
            case "LEARNER" -> Role.LEARNER;
            case "CONTRIBUTOR" -> Role.CONTRIBUTOR;
            case "REVIEWER" -> Role.REVIEWER;
            default -> throw new BusinessRuleException(
                    "Role must be LEARNER, CONTRIBUTOR, or REVIEWER."
            );
        };
    }

    /**
     * Verifies the email and password, then returns a signed JWT.
     */
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        authRateLimitService.checkAllowed(email);

        // AuthenticationManager calls CustomUserDetailsService and
        // BCryptPasswordEncoder.matches() to verify the password.
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.password())
            );
            authRateLimitService.clearFailures(email);
        } catch (AuthenticationException exception) {
            authRateLimitService.recordFailure(email);
            throw exception;
        }

        User user = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new UsernameNotFoundException("User account was not found."));

        Role defaultRole = user.getRole();
        if (defaultRole == null && !user.getRoles().isEmpty()) {
            defaultRole = user.getRoles().get(0);
        }

        String token = jwtService.generateToken(user, defaultRole);

        return new AuthResponse(token, "Bearer", jwtService.getExpirationMs(), toUserResponse(user, defaultRole));
    }

    /**
     * Returns the profile and active session role of the user identified by the JWT.
     */
    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String email, Role activeRole) {
        User user = userRepository.findByEmail(normalizeEmail(email))
                .orElseThrow(() -> new UsernameNotFoundException("User account was not found."));

        Role resolvedActive = (activeRole != null && user.hasRole(activeRole)) ? activeRole : user.getRole();
        return toUserResponse(user, resolvedActive);
    }

    /**
     * Activates an additional role on an authenticated user's account.
     * Learners and Contributors can activate each other directly.
     * Activating REVIEWER requires a valid, single-use invitation code.
     */
    @Transactional
    public RoleActionResponse activateRole(String email, Role currentActiveRole, ActivateRoleRequest request) {
        Role targetRole = resolveRoleStrict(request.role());

        User user = userRepository.findByEmail(normalizeEmail(email))
                .orElseThrow(() -> new UsernameNotFoundException("User account was not found."));

        if (userRoleRepository.existsByUserIdAndRole(user.getId(), targetRole) || user.hasRole(targetRole)) {
            throw new ConflictException("You already have the " + formatRoleLabel(targetRole) + " role activated.");
        }

        ReviewerInvitationCode invitation = null;
        if (targetRole == Role.REVIEWER) {
            invitation = reviewerInvitationService.validateForRegistration(request.invitationCode());
        }

        user.addRole(targetRole);
        userRepository.saveAndFlush(user);

        if (invitation != null) {
            reviewerInvitationService.markUsed(invitation, user);
        }

        Role preservedActiveRole = (currentActiveRole != null && user.hasRole(currentActiveRole))
                ? currentActiveRole
                : user.getRole();

        String updatedToken = jwtService.generateToken(user, preservedActiveRole);

        return new RoleActionResponse(
                formatRoleLabel(targetRole) + " role activated successfully.",
                updatedToken,
                "Bearer",
                jwtService.getExpirationMs(),
                toUserResponse(user, preservedActiveRole)
        );
    }

    /**
     * Switches the authenticated user's active role to another role they own,
     * issuing a freshly signed JWT pinned to the new activeRole.
     */
    @Transactional(readOnly = true)
    public RoleActionResponse switchRole(String email, SwitchRoleRequest request) {
        Role targetRole = resolveRoleStrict(request.role());

        User user = userRepository.findByEmail(normalizeEmail(email))
                .orElseThrow(() -> new UsernameNotFoundException("User account was not found."));

        if (!userRoleRepository.existsByUserIdAndRole(user.getId(), targetRole) && !user.hasRole(targetRole)) {
            throw new ForbiddenOperationException(
                    "You do not have permission to switch to the " + formatRoleLabel(targetRole) + " role."
            );
        }

        String updatedToken = jwtService.generateToken(user, targetRole);

        return new RoleActionResponse(
                "Switched active role to " + formatRoleLabel(targetRole) + ".",
                updatedToken,
                "Bearer",
                jwtService.getExpirationMs(),
                toUserResponse(user, targetRole)
        );
    }

    private Role resolveRoleStrict(String rawRole) {
        if (rawRole == null || rawRole.isBlank()) {
            throw new BusinessRuleException("Role is required.");
        }
        return resolveRole(rawRole);
    }

    private String formatRoleLabel(Role role) {
        return switch (role) {
            case LEARNER -> "Learner";
            case CONTRIBUTOR -> "Contributor";
            case REVIEWER -> "Reviewer";
        };
    }

    private String normalizeEmail(String email) {
        // Emails are case-insensitive in practice, so we store them in lowercase.
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private UserResponse toUserResponse(User user, Role activeRole) {
        Role effectiveRole = (activeRole != null && user.hasRole(activeRole)) ? activeRole : user.getRole();
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                effectiveRole,
                effectiveRole,
                user.getRoles(),
                user.getPreferredLanguage(),
                user.getCreatedAt()
        );
    }
}
