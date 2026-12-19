package com.openpath.controller;

import com.openpath.dto.EnrollmentResponse;
import com.openpath.dto.LearningPathReorderRequest;
import com.openpath.dto.LearningPathRequest;
import com.openpath.dto.LearningPathResponse;
import com.openpath.dto.PathItemRequest;
import com.openpath.entity.User;
import com.openpath.enums.DifficultyLevel;
import com.openpath.service.CurrentUserService;
import com.openpath.service.LearningPathService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Endpoints for building learning paths, managing ordered steps, and enrolling.
 */
@RestController
@RequestMapping("/api/learning-paths")
@Tag(name = "Learning Paths", description = "Structured learning roadmaps, ordered steps, prerequisites, and enrollment")
public class LearningPathController {

    private final LearningPathService learningPathService;
    private final CurrentUserService currentUserService;

    public LearningPathController(LearningPathService learningPathService, CurrentUserService currentUserService) {
        this.learningPathService = learningPathService;
        this.currentUserService = currentUserService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Create a new learning path (Contributor only)")
    public LearningPathResponse createPath(
            @Valid @RequestBody LearningPathRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.createPath(request, contributor);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Update learning path details (Owner Contributor only)")
    public LearningPathResponse updatePath(
            @PathVariable Long id,
            @Valid @RequestBody LearningPathRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.updatePath(id, request, contributor);
    }

    @GetMapping
    @Operation(summary = "List published learning paths with optional topic, language, and difficulty filters")
    public List<LearningPathResponse> listPublishedPaths(
            @RequestParam(required = false) String topic,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) DifficultyLevel difficulty,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.listPublishedPaths(topic, language, difficulty, user);
    }

    @GetMapping("/mine")
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "List learning paths created by the signed-in Contributor")
    public List<LearningPathResponse> listMyPaths(@AuthenticationPrincipal UserDetails userDetails) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.listMyPaths(contributor);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get details and ordered steps of a learning path")
    public LearningPathResponse getPathDetail(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User user = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.getPathDetail(id, user);
    }

    @PostMapping("/{id}/items")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Add an ordered approved resource step with optional prerequisite (Owner Contributor)")
    public LearningPathResponse addPathItem(
            @PathVariable Long id,
            @Valid @RequestBody PathItemRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.addPathItem(id, request, contributor);
    }

    @PatchMapping("/{id}/items/{itemId}/prerequisite")
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Update prerequisite for a step while checking for circular dependencies")
    public LearningPathResponse updatePrerequisite(
            @PathVariable Long id,
            @PathVariable Long itemId,
            @RequestParam(required = false) Long prerequisiteItemId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.updatePrerequisite(id, itemId, prerequisiteItemId, contributor);
    }

    @DeleteMapping("/{id}/items/{itemId}")
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Remove a step from an owned learning path")
    public LearningPathResponse deletePathItem(
            @PathVariable Long id,
            @PathVariable Long itemId,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.deletePathItem(id, itemId, contributor);
    }

    @PutMapping("/{id}/items/reorder")
    @PreAuthorize("hasRole('CONTRIBUTOR')")
    @Operation(summary = "Reorder ordered steps inside an owned learning path")
    public LearningPathResponse reorderItems(
            @PathVariable Long id,
            @Valid @RequestBody LearningPathReorderRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User contributor = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.reorderItems(id, request.orderedItemIds(), contributor);
    }

    @PostMapping("/{id}/enroll")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('LEARNER')")
    @Operation(summary = "Enroll in a learning path (Learner only, prevents duplicate enrollment)")
    public EnrollmentResponse enroll(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        User learner = currentUserService.getByEmail(userDetails.getUsername());
        return learningPathService.enroll(id, learner);
    }
}
