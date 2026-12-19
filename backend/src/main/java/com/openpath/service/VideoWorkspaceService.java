package com.openpath.service;

import com.openpath.dto.CourseVideoWorkspaceResponse;
import com.openpath.dto.CourseVideoWorkspaceResponse.CourseLectureItem;
import com.openpath.dto.PdfPageResponse;
import com.openpath.dto.ResourceDetailResponse;
import com.openpath.dto.VideoProgressRequest;
import com.openpath.dto.VideoProgressResponse;
import com.openpath.entity.Enrollment;
import com.openpath.entity.LearningPath;
import com.openpath.entity.LearningResource;
import com.openpath.entity.ResourcePdfPage;
import com.openpath.entity.User;
import com.openpath.entity.VideoWatchProgress;
import com.openpath.enums.ResourceFormat;
import com.openpath.exception.BusinessRuleException;
import com.openpath.repository.EnrollmentRepository;
import com.openpath.repository.LearningPathRepository;
import com.openpath.repository.LearningResourceRepository;
import com.openpath.repository.ResourcePdfPageRepository;
import com.openpath.repository.VideoWatchProgressRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Provides structured video classroom data: curriculum lectures, resume timestamp,
 * manual completion state, linked 50-page notes PDF, and chapter-level study pages.
 */
@Service
public class VideoWorkspaceService {

    private final ResourceService resourceService;
    private final LearningResourceRepository resourceRepository;
    private final LearningPathRepository pathRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final VideoWatchProgressRepository progressRepository;
    private final ResourcePdfPageRepository pdfPageRepository;

    public VideoWorkspaceService(
            ResourceService resourceService,
            LearningResourceRepository resourceRepository,
            LearningPathRepository pathRepository,
            EnrollmentRepository enrollmentRepository,
            VideoWatchProgressRepository progressRepository,
            ResourcePdfPageRepository pdfPageRepository
    ) {
        this.resourceService = resourceService;
        this.resourceRepository = resourceRepository;
        this.pathRepository = pathRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.progressRepository = progressRepository;
        this.pdfPageRepository = pdfPageRepository;
    }

    @Transactional
    public CourseVideoWorkspaceResponse getVideoWorkspace(Long resourceId, User currentUser) {
        ResourceDetailResponse detail = resourceService.getResourceDetail(resourceId, currentUser);
        LearningResource active = resourceService.findResource(resourceId);

        String courseSlug = active.getCourseSlug();
        List<LearningResource> courseItems = new ArrayList<>();
        if (courseSlug != null && !courseSlug.isBlank()) {
            courseItems = resourceRepository.findByCourseSlugAndPublishedTrueOrderByChapterNumberAscIdAsc(courseSlug);
        }

        LearningResource notesRes = null;
        if (active.getNotesResourceId() != null) {
            notesRes = resourceRepository.findById(active.getNotesResourceId()).orElse(null);
        }
        LearningResource practiceRes = null;

        List<LearningResource> videoLectures = new ArrayList<>();
        List<Long> videoIds = new ArrayList<>();
        for (LearningResource item : courseItems) {
            if (item.getFormat() == ResourceFormat.VIDEO) {
                videoLectures.add(item);
                videoIds.add(item.getId());
            } else if (item.getFormat() == ResourceFormat.PDF && notesRes == null) {
                notesRes = item;
            } else if (item.getFormat() == ResourceFormat.PRACTICE && practiceRes == null) {
                practiceRes = item;
            }
        }
        if (videoLectures.isEmpty() && active.getFormat() == ResourceFormat.VIDEO) {
            videoLectures.add(active);
            videoIds.add(active.getId());
        }

        Map<Long, VideoWatchProgress> progressByResource = new HashMap<>();
        if (!videoIds.isEmpty()) {
            List<VideoWatchProgress> savedList = progressRepository.findByUserIdAndResourceIdIn(currentUser.getId(), videoIds);
            for (VideoWatchProgress wp : savedList) {
                progressByResource.put(wp.getResource().getId(), wp);
            }
        }

        List<CourseLectureItem> curriculum = new ArrayList<>();
        Long prevId = null;
        Long nextId = null;
        int completedCount = 0;

        for (int i = 0; i < videoLectures.size(); i++) {
            LearningResource lec = videoLectures.get(i);
            VideoWatchProgress wp = progressByResource.get(lec.getId());
            boolean done = wp != null && wp.isManuallyCompleted();
            if (done) {
                completedCount++;
            }
            if (lec.getId().equals(active.getId())) {
                if (i > 0) {
                    prevId = videoLectures.get(i - 1).getId();
                }
                if (i + 1 < videoLectures.size()) {
                    nextId = videoLectures.get(i + 1).getId();
                }
            }
            curriculum.add(new CourseLectureItem(
                    lec.getId(),
                    lec.getTitle(),
                    lec.getChapterNumber(),
                    lec.getChapterTitle(),
                    lec.getEducatorName() != null ? lec.getEducatorName() : lec.getContributor().getName(),
                    lec.getLanguage(),
                    lec.getThumbnailUrl(),
                    lec.getEstimatedDurationMinutes(),
                    lec.getPdfPageStart(),
                    lec.getPdfPageEnd(),
                    done,
                    wp != null ? wp.getLastPositionSeconds() : 0,
                    wp != null ? wp.getDurationSeconds() : 0
            ));
        }

        // Resolve matching Learning Path and Learner enrollment if available
        Long learningPathId = null;
        Long enrollmentId = null;
        String courseTitle = active.getSubject() != null ? active.getSubject() : active.getTopic();
        List<LearningPath> topicPaths = pathRepository.findByTopicIgnoreCaseAndPublishedTrueOrderByCreatedAtDesc(
                active.getTopic() != null ? active.getTopic() : courseTitle
        );
        if (topicPaths.isEmpty() && active.getSubject() != null) {
            topicPaths = pathRepository.findByTopicIgnoreCaseAndPublishedTrueOrderByCreatedAtDesc(active.getSubject());
        }
        if (!topicPaths.isEmpty()) {
            LearningPath lp = topicPaths.get(0);
            learningPathId = lp.getId();
            courseTitle = lp.getTitle();
            Optional<Enrollment> enrOpt = enrollmentRepository.findByLearnerIdAndLearningPathId(currentUser.getId(), lp.getId());
            if (enrOpt.isPresent()) {
                enrollmentId = enrOpt.get().getId();
            }
        }

        int pct = videoLectures.isEmpty() ? 0 : (int) Math.round((completedCount * 100.0) / videoLectures.size());

        VideoWatchProgress activeProgress = progressByResource.get(active.getId());
        VideoProgressResponse watchResp = activeProgress != null
                ? toResponse(activeProgress)
                : new VideoProgressResponse(active.getId(), 0, 0, false, null, null);

        List<PdfPageResponse> chapterPages = new ArrayList<>();
        if (notesRes != null) {
            int start = active.getPdfPageStart() != null ? active.getPdfPageStart() : 1;
            int end = active.getPdfPageEnd() != null ? active.getPdfPageEnd() : Math.min(start + 4, 50);
            List<ResourcePdfPage> allPages = pdfPageRepository.findByResourceIdOrderByPageNumberAsc(notesRes.getId());
            for (ResourcePdfPage p : allPages) {
                if (p.getPageNumber() >= start && p.getPageNumber() <= end) {
                    String txt = p.getExtractedText() != null ? p.getExtractedText() : p.getOcrTranscript();
                    chapterPages.add(new PdfPageResponse(
                            p.getPageNumber(),
                            txt,
                            p.getOcrTranscript(),
                            p.getTextSource(),
                            p.getUpdatedAt()
                    ));
                }
            }
        }

        return new CourseVideoWorkspaceResponse(
                detail,
                courseTitle,
                courseSlug,
                learningPathId,
                enrollmentId,
                pct,
                notesRes != null ? notesRes.getId() : null,
                notesRes != null ? notesRes.getTitle() : null,
                notesRes != null ? notesRes.getPageCount() : null,
                practiceRes != null ? practiceRes.getId() : null,
                practiceRes != null ? practiceRes.getTitle() : null,
                practiceRes != null ? practiceRes.getResourceUrl() : null,
                prevId,
                nextId,
                watchResp,
                curriculum,
                chapterPages
        );
    }

    @Transactional
    public VideoProgressResponse saveProgress(Long resourceId, VideoProgressRequest request, User currentUser) {
        LearningResource res = resourceService.findResource(resourceId);
        if (!res.isPublished() && !res.getContributor().getId().equals(currentUser.getId())) {
            throw new BusinessRuleException("Only approved resources can record learner progress.");
        }

        VideoWatchProgress wp = progressRepository.findByUserIdAndResourceId(currentUser.getId(), resourceId)
                .orElseGet(() -> {
                    VideoWatchProgress created = new VideoWatchProgress();
                    created.setUser(currentUser);
                    created.setResource(res);
                    return created;
                });

        wp.setLastPositionSeconds(Math.max(0, request.lastPositionSeconds()));
        if (request.durationSeconds() > 0) {
            wp.setDurationSeconds(request.durationSeconds());
        }
        // Only update completion when explicitly triggered by the learner ("Mark as completed")
        if (request.manuallyCompleted() != null) {
            wp.setManuallyCompleted(request.manuallyCompleted());
            wp.setCompletedAt(request.manuallyCompleted() ? LocalDateTime.now() : null);
        }

        VideoWatchProgress saved = progressRepository.save(wp);
        return toResponse(saved);
    }

    private VideoProgressResponse toResponse(VideoWatchProgress wp) {
        return new VideoProgressResponse(
                wp.getResource().getId(),
                wp.getLastPositionSeconds(),
                wp.getDurationSeconds(),
                wp.isManuallyCompleted(),
                wp.getCompletedAt(),
                wp.getUpdatedAt()
        );
    }
}
