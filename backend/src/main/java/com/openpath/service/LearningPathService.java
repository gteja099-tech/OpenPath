package com.openpath.service;

import com.openpath.dto.EnrollmentResponse;
import com.openpath.dto.LearningPathRequest;
import com.openpath.dto.LearningPathResponse;
import com.openpath.dto.PathItemRequest;
import com.openpath.dto.PathItemResponse;
import com.openpath.dto.ProgressItemResponse;
import com.openpath.entity.Enrollment;
import com.openpath.entity.LearningPath;
import com.openpath.entity.LearningResource;
import com.openpath.entity.PathItem;
import com.openpath.entity.Progress;
import com.openpath.entity.User;
import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.EnrollmentStatus;
import com.openpath.enums.ResourceStatus;
import com.openpath.exception.BusinessRuleException;
import com.openpath.exception.ConflictException;
import com.openpath.exception.ForbiddenOperationException;
import com.openpath.exception.ResourceNotFoundException;
import com.openpath.repository.EnrollmentRepository;
import com.openpath.repository.LearningPathRepository;
import com.openpath.repository.PathItemRepository;
import com.openpath.repository.ProgressRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Manages structured learning paths, prerequisite validation, learner enrollment,
 * and step-by-step progress tracking.
 */
@Service
public class LearningPathService {

    private final LearningPathRepository pathRepository;
    private final PathItemRepository pathItemRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final ProgressRepository progressRepository;
    private final ResourceService resourceService;

    public LearningPathService(
            LearningPathRepository pathRepository,
            PathItemRepository pathItemRepository,
            EnrollmentRepository enrollmentRepository,
            ProgressRepository progressRepository,
            ResourceService resourceService
    ) {
        this.pathRepository = pathRepository;
        this.pathItemRepository = pathItemRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.progressRepository = progressRepository;
        this.resourceService = resourceService;
    }

    @Transactional
    public LearningPathResponse createPath(LearningPathRequest request, User contributor) {
        LearningPath path = new LearningPath();
        path.setCreator(contributor);
        path.setTitle(request.title().trim());
        path.setDescription(request.description().trim());
        path.setTopic(request.topic().trim());
        path.setLanguage(request.language().trim());
        path.setDifficultyLevel(request.difficultyLevel());
        path.setPublished(true);

        LearningPath saved = pathRepository.save(path);
        return toPathResponse(saved, contributor);
    }

    @Transactional
    public LearningPathResponse updatePath(Long pathId, LearningPathRequest request, User contributor) {
        LearningPath path = findPath(pathId);
        if (!path.getCreator().getId().equals(contributor.getId())) {
            throw new ForbiddenOperationException("You can only edit learning paths that you created.");
        }
        path.setTitle(request.title().trim());
        path.setDescription(request.description().trim());
        path.setTopic(request.topic().trim());
        path.setLanguage(request.language().trim());
        path.setDifficultyLevel(request.difficultyLevel());
        LearningPath saved = pathRepository.save(path);
        return toPathResponse(saved, contributor);
    }

    @Transactional(readOnly = true)
    public List<LearningPathResponse> listPublishedPaths(
            String topic,
            String language,
            DifficultyLevel difficulty,
            User currentUser
    ) {
        List<LearningPath> paths = pathRepository.findPublishedFiltered(
                topic != null ? topic.trim() : null,
                language != null ? language.trim() : null,
                difficulty
        );
        List<LearningPathResponse> result = new ArrayList<>();
        for (LearningPath path : paths) {
            result.add(toPathResponse(path, currentUser));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<LearningPathResponse> listMyPaths(User contributor) {
        List<LearningPath> paths = pathRepository.findByCreatorIdOrderByUpdatedAtDesc(contributor.getId());
        List<LearningPathResponse> result = new ArrayList<>();
        for (LearningPath path : paths) {
            result.add(toPathResponse(path, contributor));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public LearningPathResponse getPathDetail(Long pathId, User currentUser) {
        LearningPath path = findPath(pathId);
        return toPathResponse(path, currentUser);
    }

    @Transactional
    public LearningPathResponse addPathItem(Long pathId, PathItemRequest request, User contributor) {
        LearningPath path = findPath(pathId);

        if (!path.getCreator().getId().equals(contributor.getId())) {
            throw new ForbiddenOperationException("You can only modify learning paths that you created.");
        }

        LearningResource resource = resourceService.findResource(request.resourceId());
        if (!resource.isPublished() || resource.getStatus() != ResourceStatus.APPROVED) {
            throw new BusinessRuleException("Only approved and published resources can be added to a learning path.");
        }

        if (pathItemRepository.existsByLearningPathIdAndResourceId(pathId, resource.getId())) {
            throw new ConflictException("This resource is already included in the learning path.");
        }

        List<PathItem> existingItems = pathItemRepository.findByLearningPathIdOrderByStepOrderAscIdAsc(pathId);
        for (PathItem existing : existingItems) {
            if (existing.getStepOrder() != null && existing.getStepOrder().equals(request.stepOrder())) {
                throw new BusinessRuleException("Step number " + request.stepOrder() + " already exists in this learning path.");
            }
        }

        PathItem prerequisite = null;
        if (request.prerequisiteItemId() != null) {
            prerequisite = pathItemRepository.findById(request.prerequisiteItemId())
                    .orElseThrow(() -> new ResourceNotFoundException("Prerequisite step not found."));

            if (!prerequisite.getLearningPath().getId().equals(pathId)) {
                throw new BusinessRuleException("Prerequisite must belong to the same learning path.");
            }
        }

        PathItem item = new PathItem();
        item.setLearningPath(path);
        item.setResource(resource);
        item.setStepOrder(request.stepOrder());
        item.setPrerequisiteItem(prerequisite);
        item.setNotes(request.notes() != null ? request.notes().trim() : null);

        PathItem savedItem = pathItemRepository.save(item);
        return toPathResponse(path, contributor);
    }

    @Transactional
    public LearningPathResponse updatePrerequisite(Long pathId, Long itemId, Long prerequisiteItemId, User contributor) {
        LearningPath path = findPath(pathId);
        if (!path.getCreator().getId().equals(contributor.getId())) {
            throw new ForbiddenOperationException("You can only modify learning paths that you created.");
        }

        PathItem item = pathItemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Path item not found."));
        if (!item.getLearningPath().getId().equals(pathId)) {
            throw new BusinessRuleException("Path item does not belong to this learning path.");
        }

        if (prerequisiteItemId == null) {
            item.setPrerequisiteItem(null);
            pathItemRepository.save(item);
            return toPathResponse(path, contributor);
        }

        if (prerequisiteItemId.equals(itemId)) {
            throw new BusinessRuleException("A step cannot depend on itself as a prerequisite.");
        }

        PathItem prereq = pathItemRepository.findById(prerequisiteItemId)
                .orElseThrow(() -> new ResourceNotFoundException("Prerequisite step not found."));

        if (!prereq.getLearningPath().getId().equals(pathId)) {
            throw new BusinessRuleException("Prerequisite must belong to the same learning path.");
        }

        // Check for cycles BEFORE mutating the managed entity.
        validateNoPrerequisiteCycle(itemId, prereq);
        item.setPrerequisiteItem(prereq);
        pathItemRepository.save(item);

        return toPathResponse(path, contributor);
    }

    @Transactional
    public LearningPathResponse deletePathItem(Long pathId, Long itemId, User contributor) {
        LearningPath path = findPath(pathId);
        if (!path.getCreator().getId().equals(contributor.getId())) {
            throw new ForbiddenOperationException("You can only modify learning paths that you created.");
        }

        PathItem item = pathItemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Path item not found."));
        if (!item.getLearningPath().getId().equals(pathId)) {
            throw new BusinessRuleException("Path item does not belong to this learning path.");
        }

        List<PathItem> dependents = pathItemRepository.findByPrerequisiteItemId(itemId);
        if (!dependents.isEmpty()) {
            throw new BusinessRuleException("Remove or update steps that depend on this prerequisite before deleting it.");
        }

        pathItemRepository.delete(item);
        return toPathResponse(path, contributor);
    }

    @Transactional
    public LearningPathResponse reorderItems(Long pathId, List<Long> orderedItemIds, User contributor) {
        LearningPath path = findPath(pathId);
        if (!path.getCreator().getId().equals(contributor.getId())) {
            throw new ForbiddenOperationException("You can only modify learning paths that you created.");
        }

        List<PathItem> existing = pathItemRepository.findByLearningPathIdOrderByStepOrderAscIdAsc(pathId);
        if (orderedItemIds == null || orderedItemIds.size() != existing.size()) {
            throw new BusinessRuleException("Ordered item list must match all steps in this learning path.");
        }

        Map<Long, PathItem> byId = new HashMap<>();
        for (PathItem item : existing) {
            byId.put(item.getId(), item);
        }

        Set<Long> seen = new HashSet<>();
        int step = 1;
        for (Long itemId : orderedItemIds) {
            if (!seen.add(itemId) || !byId.containsKey(itemId)) {
                throw new BusinessRuleException("Invalid or duplicate path item in reorder request.");
            }
            PathItem target = byId.get(itemId);
            target.setStepOrder(step++);
            pathItemRepository.save(target);
        }
        return toPathResponse(path, contributor);
    }

    @Transactional
    public EnrollmentResponse enroll(Long pathId, User learner) {
        LearningPath path = findPath(pathId);
        if (!path.isPublished()) {
            throw new BusinessRuleException("Cannot enroll in an unpublished learning path.");
        }
        if (enrollmentRepository.existsByLearnerIdAndLearningPathId(learner.getId(), pathId)) {
            throw new ConflictException("You are already enrolled in this learning path.");
        }

        Enrollment enrollment = new Enrollment();
        enrollment.setLearner(learner);
        enrollment.setLearningPath(path);
        enrollment.setStatus(EnrollmentStatus.IN_PROGRESS);
        enrollment.setProgressPercentage(0);

        Enrollment saved = enrollmentRepository.save(enrollment);
        return toEnrollmentResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<EnrollmentResponse> getMyEnrollments(User learner) {
        List<Enrollment> enrollments = enrollmentRepository.findByLearnerIdOrderByUpdatedAtDesc(learner.getId());
        List<EnrollmentResponse> responses = new ArrayList<>();
        for (Enrollment e : enrollments) {
            responses.add(toEnrollmentResponse(e));
        }
        return responses;
    }

    @Transactional(readOnly = true)
    public EnrollmentResponse getEnrollmentDetail(Long enrollmentId, User learner) {
        Enrollment enrollment = findEnrollment(enrollmentId);
        if (!enrollment.getLearner().getId().equals(learner.getId())) {
            throw new ForbiddenOperationException("You can only view your own learning-path enrollments.");
        }
        return toEnrollmentResponse(enrollment);
    }

    @Transactional
    public EnrollmentResponse updateStepProgress(Long enrollmentId, Long pathItemId, boolean completed, User learner) {
        Enrollment enrollment = findEnrollment(enrollmentId);

        // Enforce strict record ownership.
        if (!enrollment.getLearner().getId().equals(learner.getId())) {
            throw new ForbiddenOperationException("You can only update progress for your own enrollment.");
        }

        PathItem item = pathItemRepository.findById(pathItemId)
                .orElseThrow(() -> new ResourceNotFoundException("Learning step not found."));

        if (!item.getLearningPath().getId().equals(enrollment.getLearningPath().getId())) {
            throw new BusinessRuleException("This learning step does not belong to your enrolled learning path.");
        }

        // If marking complete, verify prerequisite step is completed first.
        if (completed && item.getPrerequisiteItem() != null) {
            Optional<Progress> prereqProgress = progressRepository.findByEnrollmentIdAndPathItemId(
                    enrollmentId, item.getPrerequisiteItem().getId());
            if (prereqProgress.isEmpty() || !prereqProgress.get().isCompleted()) {
                throw new BusinessRuleException(
                        "Please complete prerequisite step \"" + item.getPrerequisiteItem().getResource().getTitle() + "\" first."
                );
            }
        }

        Progress progress = progressRepository.findByEnrollmentIdAndPathItemId(enrollmentId, pathItemId)
                .orElseGet(() -> {
                    Progress p = new Progress();
                    p.setEnrollment(enrollment);
                    p.setPathItem(item);
                    p.setLearner(learner);
                    return p;
                });

        progress.setCompleted(completed);
        progress.setCompletedAt(completed ? LocalDateTime.now() : null);
        progressRepository.save(progress);

        long totalSteps = pathItemRepository.countByLearningPathId(enrollment.getLearningPath().getId());
        long completedSteps = progressRepository.countByEnrollmentIdAndCompletedTrue(enrollmentId);

        int percentage = totalSteps > 0
                ? (int) Math.min(100, Math.round((completedSteps * 100.0) / totalSteps))
                : 0;
        enrollment.setProgressPercentage(percentage);
        if (totalSteps > 0 && completedSteps >= totalSteps) {
            enrollment.setStatus(EnrollmentStatus.COMPLETED);
            if (enrollment.getCompletedAt() == null) {
                enrollment.setCompletedAt(LocalDateTime.now());
            }
        } else {
            enrollment.setStatus(EnrollmentStatus.IN_PROGRESS);
            enrollment.setCompletedAt(null);
        }
        Enrollment updated = enrollmentRepository.save(enrollment);
        return toEnrollmentResponse(updated);
    }

    /**
     * Records a revision visit on an already completed topic without resetting progress
     * or changing the original completion timestamp or 100% completion percentage.
     */
    @Transactional
    public EnrollmentResponse recordRevision(Long enrollmentId, Long pathItemId, User learner) {
        Enrollment enrollment = findEnrollment(enrollmentId);
        if (!enrollment.getLearner().getId().equals(learner.getId())) {
            throw new ForbiddenOperationException("You can only revise topics inside your own enrollment.");
        }

        Progress progress = progressRepository.findByEnrollmentIdAndPathItemId(enrollmentId, pathItemId)
                .orElseThrow(() -> new BusinessRuleException("Complete this topic before logging a revision session."));

        if (!progress.isCompleted()) {
            throw new BusinessRuleException("Complete this topic before logging a revision session.");
        }

        progress.setRevisionCount(progress.getRevisionCount() + 1);
        progress.setLastRevisedAt(LocalDateTime.now());
        progressRepository.save(progress);

        return toEnrollmentResponse(enrollment);
    }

    /**
     * Walks prerequisite pointers upward from candidatePrereq to detect self-links or cycles
     * before modifying the managed JPA entity.
     */
    private void validateNoPrerequisiteCycle(Long itemId, PathItem candidatePrereq) {
        Set<Long> visited = new HashSet<>();
        visited.add(itemId);

        PathItem current = candidatePrereq;
        while (current != null) {
            if (current.getId() != null && !visited.add(current.getId())) {
                throw new BusinessRuleException("Circular prerequisite detected. Steps cannot form a loop.");
            }
            current = current.getPrerequisiteItem();
        }
    }

    public LearningPath findPath(Long pathId) {
        return pathRepository.findById(pathId)
                .orElseThrow(() -> new ResourceNotFoundException("Learning path not found with id: " + pathId));
    }

    private Enrollment findEnrollment(Long enrollmentId) {
        return enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Enrollment not found with id: " + enrollmentId));
    }

    private LearningPathResponse toPathResponse(LearningPath path, User currentUser) {
        List<PathItem> items = pathItemRepository.findByLearningPathIdOrderByStepOrderAscIdAsc(path.getId());
        List<PathItemResponse> itemResponses = new ArrayList<>();
        int totalDuration = 0;

        for (PathItem item : items) {
            LearningResource res = item.getResource();
            totalDuration += res.getEstimatedDurationMinutes() != null ? res.getEstimatedDurationMinutes() : 0;
            itemResponses.add(new PathItemResponse(
                    item.getId(),
                    res.getId(),
                    res.getTitle(),
                    res.getTopic(),
                    res.getLanguage(),
                    res.getDifficultyLevel(),
                    res.getFormat(),
                    res.getEstimatedDurationMinutes(),
                    res.isLowBandwidthFriendly(),
                    item.getStepOrder(),
                    item.getPrerequisiteItem() != null ? item.getPrerequisiteItem().getId() : null,
                    item.getPrerequisiteItem() != null ? item.getPrerequisiteItem().getResource().getTitle() : null,
                    item.getNotes(),
                    item.getChapterNumber(),
                    item.getChapterTitle(),
                    item.getPdfPageStart(),
                    item.getPdfPageEnd()
            ));
        }

        Long enrollmentId = null;
        Integer progressPct = null;
        if (currentUser != null) {
            Optional<Enrollment> enrollmentOpt = enrollmentRepository
                    .findByLearnerIdAndLearningPathId(currentUser.getId(), path.getId());
            if (enrollmentOpt.isPresent()) {
                enrollmentId = enrollmentOpt.get().getId();
                progressPct = enrollmentOpt.get().getProgressPercentage();
            }
        }

        return new LearningPathResponse(
                path.getId(),
                path.getTitle(),
                path.getDescription(),
                path.getTopic(),
                path.getLanguage(),
                path.getDifficultyLevel(),
                path.isPublished(),
                path.getCreator().getId(),
                path.getCreator().getName(),
                itemResponses.size(),
                totalDuration,
                enrollmentId,
                progressPct,
                itemResponses,
                path.getCreatedAt(),
                path.getUpdatedAt()
        );
    }

    private EnrollmentResponse toEnrollmentResponse(Enrollment enrollment) {
        LearningPath path = enrollment.getLearningPath();
        List<PathItem> pathItems = pathItemRepository.findByLearningPathIdOrderByStepOrderAscIdAsc(path.getId());
        List<Progress> progressList = progressRepository.findByEnrollmentId(enrollment.getId());

        Map<Long, Progress> progressByItem = new HashMap<>();
        for (Progress p : progressList) {
            progressByItem.put(p.getPathItem().getId(), p);
        }

        List<ProgressItemResponse> items = new ArrayList<>();
        int completedCount = 0;
        boolean assignedInProgress = false;
        for (PathItem item : pathItems) {
            Progress p = progressByItem.get(item.getId());
            boolean completed = p != null && p.isCompleted();
            if (completed) {
                completedCount++;
            }

            boolean prereqDone = true;
            String lockedReason = null;
            if (item.getPrerequisiteItem() != null) {
                Progress prereqProg = progressByItem.get(item.getPrerequisiteItem().getId());
                prereqDone = prereqProg != null && prereqProg.isCompleted();
                if (!prereqDone) {
                    lockedReason = "Complete " + item.getPrerequisiteItem().getResource().getTitle()
                            + " before continuing to " + item.getResource().getTitle() + ".";
                }
            }

            String stepStatus;
            if (completed) {
                stepStatus = "COMPLETED";
            } else if (!prereqDone) {
                stepStatus = "LOCKED";
            } else if (!assignedInProgress && enrollment.getProgressPercentage() > 0) {
                stepStatus = "IN_PROGRESS";
                assignedInProgress = true;
            } else {
                stepStatus = "AVAILABLE";
            }

            items.add(new ProgressItemResponse(
                    item.getId(),
                    item.getStepOrder(),
                    item.getResource().getId(),
                    item.getResource().getTitle(),
                    item.getResource().getEstimatedDurationMinutes(),
                    item.getPrerequisiteItem() != null ? item.getPrerequisiteItem().getId() : null,
                    item.getPrerequisiteItem() != null ? item.getPrerequisiteItem().getResource().getTitle() : null,
                    completed,
                    p != null ? p.getCompletedAt() : null,
                    stepStatus,
                    lockedReason,
                    p != null ? p.getRevisionCount() : 0,
                    p != null ? p.getLastRevisedAt() : null
            ));
        }

        return new EnrollmentResponse(
                enrollment.getId(),
                path.getId(),
                path.getTitle(),
                path.getTopic(),
                path.getLanguage(),
                enrollment.getStatus(),
                enrollment.getProgressPercentage(),
                completedCount,
                pathItems.size(),
                enrollment.getEnrolledAt(),
                enrollment.getCompletedAt(),
                items
        );
    }
}
