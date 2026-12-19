package com.openpath.controller;

import com.openpath.dto.LearnerPreferenceRequest;
import com.openpath.dto.LearnerPreferenceResponse;
import com.openpath.dto.MessageResponse;
import com.openpath.dto.NotificationResponse;
import com.openpath.entity.User;
import com.openpath.service.CurrentUserService;
import com.openpath.service.LearnerPreferenceService;
import com.openpath.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * Endpoints for Learner Preferences and user Notifications.
 */
@RestController
@RequestMapping("/api")
@Tag(name = "Preferences & Notifications", description = "Learner preferences and user notifications")
public class PreferenceAndNotificationController {

    private final LearnerPreferenceService preferenceService;
    private final NotificationService notificationService;
    private final CurrentUserService currentUserService;

    public PreferenceAndNotificationController(
            LearnerPreferenceService preferenceService,
            NotificationService notificationService,
            CurrentUserService currentUserService
    ) {
        this.preferenceService = preferenceService;
        this.notificationService = notificationService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/preferences")
    @PreAuthorize("hasRole('LEARNER')")
    @Operation(summary = "Get the signed-in Learner's language, accessibility, and reminder preferences")
    public LearnerPreferenceResponse getPreferences(@AuthenticationPrincipal UserDetails userDetails) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return preferenceService.getPreferences(learner);
    }

    @PutMapping("/preferences")
    @PreAuthorize("hasRole('LEARNER')")
    @Operation(summary = "Update the signed-in Learner's preferences and accessibility settings")
    public LearnerPreferenceResponse updatePreferences(
            @Valid @RequestBody LearnerPreferenceRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return preferenceService.updatePreferences(learner, request);
    }

    @PostMapping("/preferences/reset")
    @PreAuthorize("hasRole('LEARNER')")
    @Operation(summary = "Reset reading and UI accessibility settings to defaults")
    public LearnerPreferenceResponse resetAccessibilityPreferences(@AuthenticationPrincipal UserDetails userDetails) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return preferenceService.resetAccessibilitySettings(learner);
    }

    @GetMapping("/notifications")
    @Operation(summary = "List notifications for the signed-in user")
    public List<NotificationResponse> getNotifications(@AuthenticationPrincipal UserDetails userDetails) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        return notificationService.getMyNotifications(user);
    }

    @GetMapping("/notifications/unread-count")
    @Operation(summary = "Get count of unread notifications")
    public Map<String, Long> getUnreadCount(@AuthenticationPrincipal UserDetails userDetails) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        return Map.of("unreadCount", notificationService.getUnreadCount(user));
    }

    @PatchMapping("/notifications/{id}/read")
    @Operation(summary = "Mark one notification as read")
    public NotificationResponse markRead(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        return notificationService.markAsRead(id, user);
    }

    @PatchMapping("/notifications/read-all")
    @Operation(summary = "Mark all notifications as read")
    public MessageResponse markAllRead(@AuthenticationPrincipal UserDetails userDetails) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        notificationService.markAllAsRead(user);
        return new MessageResponse("All notifications marked as read.");
    }
}
