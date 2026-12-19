package com.openpath.service;

import com.openpath.dto.ResolveReportRequest;
import com.openpath.dto.ResourceRatingRequest;
import com.openpath.dto.ResourceRatingResponse;
import com.openpath.dto.ResourceReportRequest;
import com.openpath.dto.ResourceReportResponse;
import com.openpath.entity.LearningExperience;
import com.openpath.entity.LearningResource;
import com.openpath.entity.ResourceRating;
import com.openpath.entity.ResourceReport;
import com.openpath.entity.User;
import com.openpath.enums.NotificationType;
import com.openpath.enums.ReportCategory;
import com.openpath.enums.ReportStatus;
import com.openpath.enums.ReportTargetType;
import com.openpath.exception.BusinessRuleException;
import com.openpath.exception.ResourceNotFoundException;
import com.openpath.repository.BookmarkRepository;
import com.openpath.repository.LearningExperienceRepository;
import com.openpath.repository.LearningResourceRepository;
import com.openpath.repository.ProgressRepository;
import com.openpath.repository.ResourceRatingRepository;
import com.openpath.repository.ResourceReportRepository;
import com.openpath.repository.ResourceViewRepository;
import com.openpath.repository.StudySessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Handles Learner resource ratings/reviews (requiring prior engagement)
 * and Reviewer moderation of reported community or rating content.
 */
@Service
public class RatingAndModerationService {

    private final ResourceRatingRepository ratingRepository;
    private final ResourceReportRepository reportRepository;
    private final LearningResourceRepository resourceRepository;
    private final LearningExperienceRepository experienceRepository;
    private final ResourceViewRepository viewRepository;
    private final BookmarkRepository bookmarkRepository;
    private final StudySessionRepository sessionRepository;
    private final ProgressRepository progressRepository;
    private final NotificationService notificationService;

    public RatingAndModerationService(
            ResourceRatingRepository ratingRepository,
            ResourceReportRepository reportRepository,
            LearningResourceRepository resourceRepository,
            LearningExperienceRepository experienceRepository,
            ResourceViewRepository viewRepository,
            BookmarkRepository bookmarkRepository,
            StudySessionRepository sessionRepository,
            ProgressRepository progressRepository,
            NotificationService notificationService
    ) {
        this.ratingRepository = ratingRepository;
        this.reportRepository = reportRepository;
        this.resourceRepository = resourceRepository;
        this.experienceRepository = experienceRepository;
        this.viewRepository = viewRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.sessionRepository = sessionRepository;
        this.progressRepository = progressRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public ResourceRatingResponse rateResource(Long resourceId, ResourceRatingRequest request, User learner) {
        LearningResource resource = resourceRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Resource not found."));
        if (!resource.isPublished()) {
            throw new BusinessRuleException("Only approved and published resources can be rated.");
        }

        // Verify learner has recorded engagement (viewed, bookmarked, completed a step, or logged study session).
        boolean hasEngagement = viewRepository.existsByResourceIdAndViewerId(resourceId, learner.getId())
                || bookmarkRepository.existsByLearnerIdAndResourceId(learner.getId(), resourceId)
                || progressRepository.existsByLearnerIdAndCompletedTrue(learner.getId())
                || !sessionRepository.findByLearnerIdOrderByRecordedAtDesc(learner.getId()).isEmpty();

        if (!hasEngagement) {
            throw new BusinessRuleException("Please open or study this resource before submitting a rating.");
        }

        ResourceRating rating = ratingRepository.findByResourceIdAndLearnerId(resourceId, learner.getId())
                .orElseGet(() -> {
                    ResourceRating r = new ResourceRating();
                    r.setResource(resource);
                    r.setLearner(learner);
                    return r;
                });

        rating.setOverallRating(request.overallRating());
        rating.setClarityRating(request.clarityRating());
        rating.setBeginnerFriendliness(request.beginnerFriendliness());
        rating.setPracticalUsefulness(request.practicalUsefulness());
        rating.setAccessibilityExperience(request.accessibilityExperience());
        rating.setWrittenFeedback(request.writtenFeedback() != null ? request.writtenFeedback().trim() : null);

        ResourceRating saved = ratingRepository.save(rating);
        recalculateResourceRatingStats(resource);

        return toRatingResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ResourceRatingResponse> getRatingsForResource(Long resourceId) {
        List<ResourceRating> ratings = ratingRepository.findByResourceIdOrderByUpdatedAtDesc(resourceId);
        List<ResourceRatingResponse> responses = new ArrayList<>();
        for (ResourceRating r : ratings) {
            responses.add(toRatingResponse(r));
        }
        return responses;
    }

    @Transactional(readOnly = true)
    public List<ResourceRatingResponse> getRatingsForContributor(User contributor) {
        List<ResourceRating> ratings = ratingRepository.findByResourceContributorIdOrderByUpdatedAtDesc(contributor.getId());
        List<ResourceRatingResponse> responses = new ArrayList<>();
        for (ResourceRating r : ratings) {
            responses.add(toRatingResponse(r));
        }
        return responses;
    }

    @Transactional
    public ResourceReportResponse submitReport(ResourceReportRequest request, User reporter) {
        // Validate target exists
        if (request.targetType() == ReportTargetType.RESOURCE) {
            resourceRepository.findById(request.targetId())
                    .orElseThrow(() -> new ResourceNotFoundException("Reported resource not found."));
        } else if (request.targetType() == ReportTargetType.RATING) {
            ratingRepository.findById(request.targetId())
                    .orElseThrow(() -> new ResourceNotFoundException("Reported rating not found."));
        } else if (request.targetType() == ReportTargetType.EXPERIENCE) {
            experienceRepository.findById(request.targetId())
                    .orElseThrow(() -> new ResourceNotFoundException("Reported experience not found."));
        }

        ResourceReport report = new ResourceReport();
        report.setReporter(reporter);
        report.setTargetType(request.targetType());
        report.setTargetId(request.targetId());
        report.setCategory(request.category() != null ? request.category() : ReportCategory.ACCESSIBILITY_ISSUE);
        report.setReason(request.reason().trim());
        report.setStatus(ReportStatus.OPEN);

        ResourceReport saved = reportRepository.save(report);
        return toReportResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ResourceReportResponse> listReports(ReportStatus status) {
        List<ResourceReport> list = status != null
                ? reportRepository.findByStatusOrderByCreatedAtAsc(status)
                : reportRepository.findAllByOrderByCreatedAtDesc();
        List<ResourceReportResponse> responses = new ArrayList<>();
        for (ResourceReport r : list) {
            responses.add(toReportResponse(r));
        }
        return responses;
    }

    @Transactional
    public ResourceReportResponse resolveReport(Long reportId, ResolveReportRequest request, User moderator) {
        ResourceReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found."));

        if (request.status() == ReportStatus.OPEN) {
            throw new BusinessRuleException("Resolution status must be DISMISSED or ACTION_TAKEN.");
        }

        report.setStatus(request.status());
        report.setModerator(moderator);
        report.setResolutionNote(request.resolutionNote() != null ? request.resolutionNote().trim() : null);
        report.setResolvedAt(LocalDateTime.now());

        if (request.hideTargetContent() && request.status() == ReportStatus.ACTION_TAKEN) {
            applyModerationAction(report);
        }

        ResourceReport saved = reportRepository.save(report);
        notificationService.createNotification(
                report.getReporter(),
                "Content report reviewed",
                "Your report (#" + report.getId() + ") was marked " + request.status().name() + ".",
                NotificationType.REPORT_RESOLVED,
                report.getId()
        );
        return toReportResponse(saved);
    }

    private void applyModerationAction(ResourceReport report) {
        if (report.getTargetType() == ReportTargetType.EXPERIENCE) {
            experienceRepository.findById(report.getTargetId()).ifPresent(exp -> {
                exp.setHidden(true);
                experienceRepository.save(exp);
            });
        } else if (report.getTargetType() == ReportTargetType.RATING) {
            ratingRepository.findById(report.getTargetId()).ifPresent(rating -> {
                LearningResource res = rating.getResource();
                ratingRepository.delete(rating);
                recalculateResourceRatingStats(res);
            });
        } else if (report.getTargetType() == ReportTargetType.RESOURCE) {
            resourceRepository.findById(report.getTargetId()).ifPresent(res -> {
                res.setPublished(false);
                resourceRepository.save(res);
            });
        }
    }

    private void recalculateResourceRatingStats(LearningResource resource) {
        List<ResourceRating> ratings = ratingRepository.findByResourceIdOrderByUpdatedAtDesc(resource.getId());
        if (ratings.isEmpty()) {
            resource.setAverageRating(0.0);
            resource.setRatingCount(0);
        } else {
            double sum = 0.0;
            for (ResourceRating r : ratings) {
                sum += r.getOverallRating();
            }
            double avg = Math.round((sum / ratings.size()) * 10.0) / 10.0;
            resource.setAverageRating(avg);
            resource.setRatingCount(ratings.size());
        }
        resourceRepository.save(resource);
    }

    private ResourceRatingResponse toRatingResponse(ResourceRating r) {
        return new ResourceRatingResponse(
                r.getId(),
                r.getResource().getId(),
                r.getResource().getTitle(),
                r.getLearner().getId(),
                r.getLearner().getName(),
                r.getOverallRating(),
                r.getClarityRating(),
                r.getBeginnerFriendliness(),
                r.getPracticalUsefulness(),
                r.getAccessibilityExperience(),
                r.getWrittenFeedback(),
                r.getCreatedAt(),
                r.getUpdatedAt()
        );
    }

    private ResourceReportResponse toReportResponse(ResourceReport r) {
        String targetSummary = r.getTargetType().name() + " #" + r.getTargetId();
        if (r.getTargetType() == ReportTargetType.EXPERIENCE) {
            targetSummary = experienceRepository.findById(r.getTargetId())
                    .map(LearningExperience::getTitle)
                    .orElse(targetSummary);
        } else if (r.getTargetType() == ReportTargetType.RESOURCE) {
            targetSummary = resourceRepository.findById(r.getTargetId())
                    .map(LearningResource::getTitle)
                    .orElse(targetSummary);
        } else if (r.getTargetType() == ReportTargetType.RATING) {
            targetSummary = ratingRepository.findById(r.getTargetId())
                    .map(rat -> "Review on " + rat.getResource().getTitle() + " by " + rat.getLearner().getName())
                    .orElse(targetSummary);
        }

        return new ResourceReportResponse(
                r.getId(),
                r.getReporter().getName(),
                r.getTargetType(),
                r.getTargetId(),
                r.getCategory(),
                targetSummary,
                r.getReason(),
                r.getStatus(),
                r.getModerator() != null ? r.getModerator().getName() : null,
                r.getResolutionNote(),
                r.getCreatedAt(),
                r.getResolvedAt()
        );
    }
}
