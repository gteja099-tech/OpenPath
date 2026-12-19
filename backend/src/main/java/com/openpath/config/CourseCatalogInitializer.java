package com.openpath.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.openpath.entity.AccessibilityReview;
import com.openpath.entity.LearningPath;
import com.openpath.entity.LearningResource;
import com.openpath.entity.PathItem;
import com.openpath.entity.ResourcePdfPage;
import com.openpath.entity.User;
import com.openpath.enums.ChecklistStatus;
import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.ResourceFormat;
import com.openpath.enums.ResourceStatus;
import com.openpath.enums.Role;
import com.openpath.repository.AccessibilityReviewRepository;
import com.openpath.repository.LearningPathRepository;
import com.openpath.repository.LearningResourceRepository;
import com.openpath.repository.PathItemRepository;
import com.openpath.repository.ResourcePdfPageRepository;
import com.openpath.repository.UserRepository;
import com.openpath.service.UrlSafetyService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

/**
 * Idempotently seeds the 6 structured OpenPath educational courses,
 * their 50-page handwritten-style notebook PDFs (+ cached pages for instant AI search),
 * and verified embeddable YouTube educational lectures.
 */
@Component
@Profile("!test")
@Order(3)
public class CourseCatalogInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(CourseCatalogInitializer.class);

    private final LearningResourceRepository resourceRepository;
    private final AccessibilityReviewRepository reviewRepository;
    private final LearningPathRepository pathRepository;
    private final PathItemRepository pathItemRepository;
    private final ResourcePdfPageRepository pdfPageRepository;
    private final UserRepository userRepository;
    private final UrlSafetyService urlSafetyService;
    private final ObjectMapper objectMapper;
    private final String contributorEmail;
    private final String reviewerEmail;

    public CourseCatalogInitializer(
            LearningResourceRepository resourceRepository,
            AccessibilityReviewRepository reviewRepository,
            LearningPathRepository pathRepository,
            PathItemRepository pathItemRepository,
            ResourcePdfPageRepository pdfPageRepository,
            UserRepository userRepository,
            UrlSafetyService urlSafetyService,
            ObjectMapper objectMapper,
            @Value("${app.demo.contributor.email:}") String contributorEmail,
            @Value("${app.demo.reviewer.email:}") String reviewerEmail
    ) {
        this.resourceRepository = resourceRepository;
        this.reviewRepository = reviewRepository;
        this.pathRepository = pathRepository;
        this.pathItemRepository = pathItemRepository;
        this.pdfPageRepository = pdfPageRepository;
        this.userRepository = userRepository;
        this.urlSafetyService = urlSafetyService;
        this.objectMapper = objectMapper;
        this.contributorEmail = contributorEmail;
        this.reviewerEmail = reviewerEmail;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Optional<User> contributorOpt = findAccountByEmailOrRole(contributorEmail, Role.CONTRIBUTOR);
        Optional<User> reviewerOpt = findAccountByEmailOrRole(reviewerEmail, Role.REVIEWER);
        if (contributorOpt.isEmpty() || reviewerOpt.isEmpty()) {
            log.info("Skipping CourseCatalogInitializer: contributor or reviewer account missing.");
            return;
        }
        User contributor = contributorOpt.get();
        User reviewer = reviewerOpt.get();

        if (contributor.getId().equals(reviewer.getId())) {
            log.warn("Contributor and Reviewer resolved to same user; skipping catalog auto-seed.");
            return;
        }

        try {
            ClassPathResource manifestRes = new ClassPathResource("courses/course_library.json");
            if (!manifestRes.exists()) {
                return;
            }
            JsonNode root;
            try (InputStream in = manifestRes.getInputStream()) {
                root = objectMapper.readTree(in);
            }

            JsonNode coursesNode = root.path("courses");
            if (!coursesNode.isArray()) {
                return;
            }

            int createdCount = 0;
            for (JsonNode course : coursesNode) {
                createdCount += seedSingleCourse(course, contributor, reviewer);
            }
            if (createdCount > 0) {
                log.info("CourseCatalogInitializer seeded {} new educational resources/pages across 6 courses.", createdCount);
            }
        } catch (Exception ex) {
            log.error("CourseCatalogInitializer failed: {}", ex.getMessage(), ex);
        }
    }

    private Optional<User> findAccountByEmailOrRole(String email, Role role) {
        if (email != null && !email.isBlank()) {
            Optional<User> byEmail = userRepository.findByEmail(email.trim().toLowerCase(Locale.ROOT));
            if (byEmail.isPresent()) {
                return byEmail;
            }
        }
        List<User> all = userRepository.findAll();
        for (User u : all) {
            if (u.hasRole(role)) {
                return Optional.of(u);
            }
        }
        return Optional.empty();
    }

    private int seedSingleCourse(JsonNode course, User contributor, User reviewer) {
        int newItems = 0;
        String slug = course.path("slug").asText();
        String courseTitle = course.path("title").asText();
        String subject = course.path("subject").asText();
        String topic = course.path("topic").asText();
        DifficultyLevel level = DifficultyLevel.valueOf(course.path("difficultyLevel").asText("BEGINNER"));

        // 1. Seed 50-Page Handwritten-Style Notes PDF (kept cleanly distinct from real user scanned handwriting)
        String pdfUrl = course.path("pdfUrl").asText();
        LearningResource pdfRes = upsertCourseResource(
                contributor, reviewer,
                course.path("pdfTitle").asText(),
                course.path("pdfDescription").asText(),
                topic, subject, "Handwritten-Style Course Notes",
                "English", level, ResourceFormat.PDF, "OPENPATH_NOTEBOOK",
                false, false,
                course.path("pageCount").asInt(50) * 3,
                pdfUrl,
                course.path("pdfSizeKb").asInt(260),
                course.path("pageCount").asInt(50),
                "OpenPath Curriculum Team",
                null,
                slug, 1, "Complete 50-Page Notebook", 1, course.path("pageCount").asInt(50),
                null,
                false, false,
                "Original OpenPath handwritten-style study notes with selectable text, vector diagrams, and screen-reader compatibility.",
                "CC BY 4.0 (OpenPath Handwritten-Style Original)"
        );
        if (pdfRes != null) {
            newItems += seedPdfPagesFromManifest(pdfRes, course.path("pdfPagesManifest").asText());
        }

        // 2. Seed Course Practice Sheet resource
        LearningResource practiceRes = upsertCourseResource(
                contributor, reviewer,
                course.path("practiceTitle").asText(),
                course.path("practiceDesc").asText(),
                topic, subject, "Practice Exercises & Reference",
                "English", level, ResourceFormat.PRACTICE, "EXTERNAL_URL",
                false, false,
                40,
                course.path("practiceUrl").asText(),
                120, null,
                "Official Documentation / Curated Guide",
                null,
                slug, 10, "Practice & Exercises", 46, 50,
                pdfRes != null ? pdfRes.getId() : null,
                false, false,
                "Keyboard-navigable official reference paired with handwritten-style course exercises.",
                "Open Educational Reference"
        );

        // 3. Seed Verified Embeddable Educational Video Lectures mapped to PDF page ranges
        List<LearningResource> orderedVideos = new ArrayList<>();
        JsonNode videos = course.path("videos");
        if (videos.isArray()) {
            for (JsonNode v : videos) {
                LearningResource videoRes = upsertCourseResource(
                        contributor, reviewer,
                        v.path("title").asText(),
                        v.path("description").asText(),
                        topic, subject, "Course Video Lecture",
                        v.path("language").asText("English"),
                        DifficultyLevel.valueOf(v.path("difficultyLevel").asText("BEGINNER")),
                        ResourceFormat.VIDEO,
                        "EXTERNAL_URL",
                        false, false,
                        v.path("estimatedDurationMinutes").asInt(15),
                        v.path("url").asText(),
                        null, null,
                        v.path("educatorName").asText(),
                        v.path("thumbnailUrl").asText(null),
                        slug,
                        v.path("chapterNumber").asInt(1),
                        v.path("chapterTitle").asText(),
                        v.path("pdfPageStart").asInt(1),
                        v.path("pdfPageEnd").asInt(5),
                        pdfRes != null ? pdfRes.getId() : null,
                        true, false,
                        "Verified embeddable YouTube educational lecture with educator attribution and paired OpenPath chapter PDF notes.",
                        "YouTube Standard Educational Embed"
                );
                if (videoRes != null) {
                    orderedVideos.add(videoRes);
                    newItems++;
                }
            }
        }

        // 4. Create structured LearningPath for this course idempotently
        ensureCourseLearningPath(courseTitle, subject, topic, level, contributor, pdfRes, orderedVideos, practiceRes);
        return newItems;
    }

    private LearningResource upsertCourseResource(
            User contributor,
            User reviewer,
            String title,
            String description,
            String topic,
            String subject,
            String category,
            String language,
            DifficultyLevel level,
            ResourceFormat format,
            String submissionMethod,
            boolean handwritten,
            boolean ownershipConfirmed,
            int durationMins,
            String resourceUrl,
            Integer fileSizeKb,
            Integer pageCount,
            String educatorName,
            String thumbnailUrl,
            String courseSlug,
            Integer chapterNumber,
            String chapterTitle,
            Integer pdfPageStart,
            Integer pdfPageEnd,
            Long notesResourceId,
            boolean hasCaptions,
            boolean hasTranscript,
            String a11yNotes,
            String license
    ) {
        String normalized = urlSafetyService.normalizeUrl(resourceUrl);
        Optional<LearningResource> existingOpt = resourceRepository.findFirstByNormalizedUrl(normalized);
        if (existingOpt.isEmpty()) {
            List<LearningResource> byTitle = resourceRepository.findByTitleIgnoreCase(title);
            if (!byTitle.isEmpty()) {
                existingOpt = Optional.of(byTitle.get(0));
            }
        }

        LearningResource r;
        boolean isNew = existingOpt.isEmpty();
        if (isNew) {
            r = new LearningResource();
            r.setContributor(contributor);
            r.setReviewer(reviewer);
            r.setStatus(ResourceStatus.APPROVED);
            r.setPublished(true);
            r.setReviewedAt(LocalDateTime.now());
            r.setReviewerFeedback("Verified genuine educational content, metadata, and learner accessibility.");
        } else {
            r = existingOpt.get();
        }

        r.setTitle(title);
        r.setDescription(description);
        r.setTopic(topic);
        r.setSubject(subject);
        r.setResourceCategory(category);
        r.setSubmissionMethod(submissionMethod);
        r.setHandwritten(handwritten);
        r.setOwnershipConfirmed(ownershipConfirmed);
        r.setLanguage(language);
        r.setDifficultyLevel(level);
        r.setFormat(format);
        r.setEstimatedDurationMinutes(Math.max(1, durationMins));
        r.setResourceUrl(resourceUrl);
        r.setNormalizedUrl(normalized);
        r.setVideoExternalId(urlSafetyService.extractVideoExternalId(resourceUrl));
        r.setFileSizeKb(fileSizeKb);
        r.setPageCount(pageCount);
        r.setEducatorName(educatorName);
        r.setThumbnailUrl(thumbnailUrl);
        r.setCourseSlug(courseSlug);
        r.setChapterNumber(chapterNumber);
        r.setChapterTitle(chapterTitle);
        r.setPdfPageStart(pdfPageStart);
        r.setPdfPageEnd(pdfPageEnd);
        r.setNotesResourceId(notesResourceId);
        r.setLowBandwidthFriendly(format != ResourceFormat.VIDEO);
        r.setHasCaptions(hasCaptions);
        r.setCaptionSourceType(hasCaptions ? "EXTERNAL_AVAILABLE" : "NONE");
        r.setHasTranscript(hasTranscript);
        r.setTranscriptSourceType("NONE");
        r.setKeyboardNavigable(true);
        r.setAltTextProvided(true);
        r.setReadableContrast(true);
        r.setAccessibleFormat(format == ResourceFormat.PDF || format == ResourceFormat.PRACTICE);
        r.setAccessibilityNotes(a11yNotes);
        r.setContentLicense(license);

        LearningResource saved = resourceRepository.save(r);

        if (isNew || reviewRepository.findTopByResourceIdOrderByReviewedAtDesc(saved.getId()).isEmpty()) {
            AccessibilityReview review = new AccessibilityReview();
            review.setResource(saved);
            review.setReviewer(reviewer);
            review.setMetadataComplete(true);
            review.setCaptionsStatus(hasCaptions ? ChecklistStatus.YES : ChecklistStatus.NOT_APPLICABLE);
            review.setTranscriptsStatus(hasTranscript ? ChecklistStatus.YES : ChecklistStatus.NOT_APPLICABLE);
            review.setKeyboardNavigationStatus(ChecklistStatus.YES);
            review.setAltTextStatus(ChecklistStatus.YES);
            review.setColorContrastStatus(ChecklistStatus.YES);
            review.setAccessibleFormatStatus(saved.isAccessibleFormat() ? ChecklistStatus.YES : ChecklistStatus.NOT_APPLICABLE);
            review.setDecision(ResourceStatus.APPROVED);
            review.setFeedback("Verified course library resource and accessibility metadata.");
            review.setReviewedAt(LocalDateTime.now());
            reviewRepository.save(review);
        }

        return saved;
    }

    private int seedPdfPagesFromManifest(LearningResource pdfRes, String manifestFilename) {
        if (manifestFilename == null || manifestFilename.isBlank()) {
            return 0;
        }
        List<ResourcePdfPage> existingPages = pdfPageRepository.findByResourceIdOrderByPageNumberAsc(pdfRes.getId());
        if (existingPages.size() >= 50) {
            return 0;
        }
        Map<Integer, ResourcePdfPage> byPage = new HashMap<>();
        for (ResourcePdfPage p : existingPages) {
            byPage.put(p.getPageNumber(), p);
        }
        int savedPages = 0;
        try {
            ClassPathResource pagesRes = new ClassPathResource("courses/pages/" + manifestFilename);
            if (!pagesRes.exists()) {
                return 0;
            }
            JsonNode root;
            try (InputStream in = pagesRes.getInputStream()) {
                root = objectMapper.readTree(in);
            }
            JsonNode pagesArr = root.path("pages");
            if (pagesArr.isArray()) {
                for (JsonNode pNode : pagesArr) {
                    int pageNum = pNode.path("pageNumber").asInt();
                    String txt = pNode.path("extractedText").asText("");
                    if (pageNum >= 1 && !txt.isBlank() && !byPage.containsKey(pageNum)) {
                        ResourcePdfPage page = new ResourcePdfPage();
                        page.setResource(pdfRes);
                        page.setPageNumber(pageNum);
                        page.setExtractedText(txt);
                        page.setTextSource("PDF_TEXT");
                        pdfPageRepository.save(page);
                        savedPages++;
                    }
                }
            }
        } catch (Exception ex) {
            log.warn("Failed to index PDF pages for {}: {}", pdfRes.getTitle(), ex.getMessage());
        }
        return savedPages;
    }

    private void ensureCourseLearningPath(
            String courseTitle,
            String subject,
            String topic,
            DifficultyLevel level,
            User contributor,
            LearningResource pdfRes,
            List<LearningResource> orderedVideos,
            LearningResource practiceRes
    ) {
        Optional<LearningPath> pathOpt = pathRepository.findFirstByTitleIgnoreCase(courseTitle);
        LearningPath path;
        if (pathOpt.isPresent()) {
            path = pathOpt.get();
            if (pathItemRepository.countByLearningPathId(path.getId()) > 0) {
                return;
            }
        } else {
            path = new LearningPath();
            path.setCreator(contributor);
            path.setTitle(courseTitle);
            path.setDescription("Structured chapter-wise curriculum pairing verified video lectures with a 50-page handwritten-style PDF notebook and practice exercises.");
            path.setTopic(topic);
            path.setLanguage("English");
            path.setDifficultyLevel(level);
            path.setPublished(true);
            path = pathRepository.save(path);
        }

        int stepOrder = 1;
        PathItem previousItem = null;

        if (pdfRes != null) {
            PathItem pdfStep = new PathItem();
            pdfStep.setLearningPath(path);
            pdfStep.setResource(pdfRes);
            pdfStep.setStepOrder(stepOrder++);
            pdfStep.setChapterNumber(1);
            pdfStep.setChapterTitle("50-Page Handwritten-Style Course Handbook");
            pdfStep.setPdfPageStart(1);
            pdfStep.setPdfPageEnd(50);
            pdfStep.setNotes("Reference handbook covering Chapters 1-10 (Pages 1-50). Open any chapter pages directly.");
            previousItem = pathItemRepository.save(pdfStep);
        }

        for (LearningResource vid : orderedVideos) {
            PathItem item = new PathItem();
            item.setLearningPath(path);
            item.setResource(vid);
            item.setStepOrder(stepOrder++);
            item.setPrerequisiteItem(previousItem);
            item.setChapterNumber(vid.getChapterNumber());
            item.setChapterTitle(vid.getChapterTitle());
            item.setPdfPageStart(vid.getPdfPageStart());
            item.setPdfPageEnd(vid.getPdfPageEnd());
            item.setNotes("Chapter " + vid.getChapterNumber() + ": " + vid.getChapterTitle()
                    + " (Handwritten-style notes Pages " + vid.getPdfPageStart() + "-" + vid.getPdfPageEnd() + ")");
            previousItem = pathItemRepository.save(item);
        }

        if (practiceRes != null) {
            PathItem prac = new PathItem();
            prac.setLearningPath(path);
            prac.setResource(practiceRes);
            prac.setStepOrder(stepOrder);
            prac.setPrerequisiteItem(previousItem);
            prac.setChapterNumber(10);
            prac.setChapterTitle("Practice Exercises & Revision");
            prac.setPdfPageStart(46);
            prac.setPdfPageEnd(50);
            prac.setNotes("Complete chapter practice exercises & interview revision.");
            pathItemRepository.save(prac);
        }
    }
}
