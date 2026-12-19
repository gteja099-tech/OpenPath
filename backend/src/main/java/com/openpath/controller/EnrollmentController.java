package com.openpath.controller;

import com.openpath.dto.EnrollmentResponse;
import com.openpath.dto.ProgressUpdateRequest;
import com.openpath.entity.User;
import com.openpath.service.CurrentUserService;
import com.openpath.service.LearningPathService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Endpoints for viewing enrollments and updating step-by-step learning progress.
 */
@RestController
@RequestMapping("/api/enrollments")
@PreAuthorize("hasRole('LEARNER')")
@Tag(name = "Enrollments & Progress", description = "Learner enrollments and step completion tracking")
public class EnrollmentController {

    private final LearningPathService learningPathService;
    private final CurrentUserService currentUserService;

    public EnrollmentController(LearningPathService learningPathService, CurrentUserService currentUserService) {
        this.learningPathService = learningPathService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/me")
    @Operation(summary = "List all learning-path enrollments for the signed-in Learner")
    public List<EnrollmentResponse> getMyEnrollments(@AuthenticationPrincipal UserDetails userDetails) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.getMyEnrollments(learner);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get step-by-step progress details for an owned enrollment")
    public EnrollmentResponse getEnrollmentDetail(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.getEnrollmentDetail(id, learner);
    }

    @PatchMapping("/{id}/progress/{itemId}")
    @Operation(summary = "Mark a learning step as completed or incomplete (Enrolled Learner only)")
    public EnrollmentResponse updateStepProgress(
            @PathVariable Long id,
            @PathVariable Long itemId,
            @RequestBody ProgressUpdateRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.updateStepProgress(id, itemId, request.completed(), learner);
    }

    @PostMapping("/{id}/revise/{itemId}")
    @Operation(summary = "Log a topic revision visit on an already completed step without resetting or inflating progress")
    public EnrollmentResponse recordRevision(
            @PathVariable Long id,
            @PathVariable Long itemId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.recordRevision(id, itemId, learner);
    }
}
