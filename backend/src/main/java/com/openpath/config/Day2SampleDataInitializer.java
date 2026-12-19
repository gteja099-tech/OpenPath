package com.openpath.config;

import com.openpath.entity.AccessibilityReview;
import com.openpath.entity.LearningPath;
import com.openpath.entity.LearningResource;
import com.openpath.entity.PathItem;
import com.openpath.entity.User;
import com.openpath.enums.ChecklistStatus;
import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.ResourceFormat;
import com.openpath.enums.ResourceStatus;
import com.openpath.repository.AccessibilityReviewRepository;
import com.openpath.repository.LearningPathRepository;
import com.openpath.repository.LearningResourceRepository;
import com.openpath.repository.PathItemRepository;
import com.openpath.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Optional;

/**
 * Seeds non-destructive, copyright-free sample approved resources and one sample
 * learning path on first Day 2 startup when the resource catalog is empty.
 */
@Component
@Order(2)
public class Day2SampleDataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(Day2SampleDataInitializer.class);

    private final LearningResourceRepository resourceRepository;
    private final AccessibilityReviewRepository reviewRepository;
    private final LearningPathRepository pathRepository;
    private final PathItemRepository pathItemRepository;
    private final UserRepository userRepository;
    private final String contributorEmail;
    private final String reviewerEmail;

    public Day2SampleDataInitializer(
            LearningResourceRepository resourceRepository,
            AccessibilityReviewRepository reviewRepository,
            LearningPathRepository pathRepository,
            PathItemRepository pathItemRepository,
            UserRepository userRepository,
            @Value("${app.demo.contributor.email:}") String contributorEmail,
            @Value("${app.demo.reviewer.email:}") String reviewerEmail
    ) {
        this.resourceRepository = resourceRepository;
        this.reviewRepository = reviewRepository;
        this.pathRepository = pathRepository;
        this.pathItemRepository = pathItemRepository;
        this.userRepository = userRepository;
        this.contributorEmail = contributorEmail;
        this.reviewerEmail = reviewerEmail;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (resourceRepository.count() > 0) {
            return;
        }
        if (contributorEmail.isBlank() || reviewerEmail.isBlank()) {
            return;
        }

        Optional<User> contributorOpt = userRepository.findByEmail(contributorEmail.trim().toLowerCase(Locale.ROOT));
        Optional<User> reviewerOpt = userRepository.findByEmail(reviewerEmail.trim().toLowerCase(Locale.ROOT));
        if (contributorOpt.isEmpty() || reviewerOpt.isEmpty()) {
            return;
        }

        User contributor = contributorOpt.get();
        User reviewer = reviewerOpt.get();

        LearningResource javaPdf = createApprovedResource(
                contributor, reviewer,
                "OpenPath Java Fundamentals Handbook (PDF)",
                "Original beginner-friendly Java handbook covering variables, loops, methods, OOP basics, and exception handling with simple code examples.",
                "Java", "English", DifficultyLevel.BEGINNER, ResourceFormat.PDF,
                35, "/samples/openpath-java-basics-sample.pdf", 180, true,
                false, true, true, true, true, true,
                "Lightweight text-selectable PDF formatted for screen readers and low bandwidth.",
                "CC BY 4.0 (OpenPath Original)"
        );

        LearningResource javaTelugu = createApprovedResource(
                contributor, reviewer,
                "Java OOP Basics in Simple Telugu & English",
                "Clear step-by-step beginner guide explaining Classes, Objects, Inheritance, and Encapsulation using everyday analogies.",
                "Java", "Telugu", DifficultyLevel.BEGINNER, ResourceFormat.TEXT_TUTORIAL,
                25, "https://docs.oracle.com/javase/tutorial/java/concepts/", 95, true,
                false, true, true, true, true, true,
                "Plain structured web text suitable for 2G/3G connections and keyboard navigation.",
                "Open Educational Guide"
        );

        LearningResource springGuide = createApprovedResource(
                contributor, reviewer,
                "Spring Boot REST API & JPA Architecture Guide",
                "Practical intermediate reference covering Spring Boot controllers, service layers, Spring Data JPA repositories, and REST status codes.",
                "Spring Boot", "English", DifficultyLevel.INTERMEDIATE, ResourceFormat.WEBSITE,
                45, "https://spring.io/guides/gs/rest-service/", 150, true,
                false, true, true, true, true, true,
                "Official Spring Guide with semantic HTML headings and keyboard navigation.",
                "Apache 2.0 (Spring Guides)"
        );

        LearningResource dsaPractice = createApprovedResource(
                contributor, reviewer,
                "Low-Bandwidth Java Collections & Practice Exercises",
                "Curated beginner-to-intermediate practice sheet covering ArrayList, HashMap, HashSet, and iteration patterns.",
                "Java", "English", DifficultyLevel.INTERMEDIATE, ResourceFormat.PRACTICE,
                40, "https://docs.oracle.com/javase/tutorial/collections/", 120, true,
                false, true, true, true, true, true,
                "Lightweight text exercises without heavy embedded video.",
                "Open Educational Resource"
        );

        LearningResource pendingSample = new LearningResource();
        pendingSample.setContributor(contributor);
        pendingSample.setTitle("Accessible Web Design & ARIA Checklist");
        pendingSample.setDescription("Introductory guide on keyboard focus management, semantic landmarks, color contrast, and screen-reader labels.");
        pendingSample.setTopic("Accessibility");
        pendingSample.setLanguage("English");
        pendingSample.setDifficultyLevel(DifficultyLevel.BEGINNER);
        pendingSample.setFormat(ResourceFormat.ARTICLE);
        pendingSample.setEstimatedDurationMinutes(20);
        pendingSample.setResourceUrl("https://www.w3.org/WAI/fundamentals/accessibility-intro/");
        pendingSample.setFileSizeKb(85);
        pendingSample.setLowBandwidthFriendly(true);
        pendingSample.setHasCaptions(false);
        pendingSample.setHasTranscript(true);
        pendingSample.setKeyboardNavigable(true);
        pendingSample.setAltTextProvided(true);
        pendingSample.setReadableContrast(true);
        pendingSample.setAccessibleFormat(true);
        pendingSample.setAccessibilityNotes("Submitted for Day 2 reviewer checklist demonstration.");
        pendingSample.setContentLicense("W3C Educational Reference");
        pendingSample.setStatus(ResourceStatus.PENDING_REVIEW);
        pendingSample.setPublished(false);
        resourceRepository.save(pendingSample);

        // Build one structured Java Learning Path with prerequisite chain
        LearningPath javaPath = new LearningPath();
        javaPath.setCreator(contributor);
        javaPath.setTitle("Java Fundamentals to Spring Boot Roadmap");
        javaPath.setDescription("Step-by-step accessible roadmap from core Java syntax and OOP to Collections and Spring Boot REST APIs.");
        javaPath.setTopic("Java");
        javaPath.setLanguage("English");
        javaPath.setDifficultyLevel(DifficultyLevel.BEGINNER);
        javaPath.setPublished(true);
        LearningPath savedPath = pathRepository.save(javaPath);

        PathItem step1 = new PathItem();
        step1.setLearningPath(savedPath);
        step1.setResource(javaPdf);
        step1.setStepOrder(1);
        step1.setNotes("Start with core Java syntax, variables, and loops using the interactive PDF + AI Companion.");
        step1 = pathItemRepository.save(step1);

        PathItem step2 = new PathItem();
        step2.setLearningPath(savedPath);
        step2.setResource(javaTelugu);
        step2.setStepOrder(2);
        step2.setPrerequisiteItem(step1);
        step2.setNotes("Understand OOP concepts clearly with regional language friendly analogies.");
        step2 = pathItemRepository.save(step2);

        PathItem step3 = new PathItem();
        step3.setLearningPath(savedPath);
        step3.setResource(dsaPractice);
        step3.setStepOrder(3);
        step3.setPrerequisiteItem(step2);
        step3.setNotes("Practise ArrayList, HashMap, and HashSet problems.");
        step3 = pathItemRepository.save(step3);

        PathItem step4 = new PathItem();
        step4.setLearningPath(savedPath);
        step4.setResource(springGuide);
        step4.setStepOrder(4);
        step4.setPrerequisiteItem(step3);
        step4.setNotes("Build your first REST API with Spring Boot.");
        pathItemRepository.save(step4);

        log.info("Seeded sample approved resources, 1 pending review resource, and 1 Java Learning Path.");
    }

    private LearningResource createApprovedResource(
            User contributor,
            User reviewer,
            String title,
            String description,
            String topic,
            String language,
            DifficultyLevel difficulty,
            ResourceFormat format,
            int durationMinutes,
            String url,
            Integer fileSizeKb,
            boolean lowBandwidth,
            boolean hasCaptions,
            boolean hasTranscript,
            boolean keyboardNav,
            boolean altText,
            boolean contrast,
            boolean accessibleFormat,
            String accessibilityNotes,
            String license
    ) {
        LocalDateTime now = LocalDateTime.now();
        LearningResource r = new LearningResource();
        r.setContributor(contributor);
        r.setReviewer(reviewer);
        r.setTitle(title);
        r.setDescription(description);
        r.setTopic(topic);
        r.setLanguage(language);
        r.setDifficultyLevel(difficulty);
        r.setFormat(format);
        r.setEstimatedDurationMinutes(durationMinutes);
        r.setResourceUrl(url);
        r.setFileSizeKb(fileSizeKb);
        r.setLowBandwidthFriendly(lowBandwidth);
        r.setHasCaptions(hasCaptions);
        r.setHasTranscript(hasTranscript);
        r.setKeyboardNavigable(keyboardNav);
        r.setAltTextProvided(altText);
        r.setReadableContrast(contrast);
        r.setAccessibleFormat(accessibleFormat);
        r.setAccessibilityNotes(accessibilityNotes);
        r.setContentLicense(license);
        r.setStatus(ResourceStatus.APPROVED);
        r.setPublished(true);
        r.setReviewerFeedback("Verified complete metadata and accessible format for learners.");
        r.setReviewedAt(now);
        LearningResource saved = resourceRepository.save(r);

        AccessibilityReview review = new AccessibilityReview();
        review.setResource(saved);
        review.setReviewer(reviewer);
        review.setMetadataComplete(true);
        review.setCaptionsStatus(hasCaptions ? ChecklistStatus.YES : ChecklistStatus.NOT_APPLICABLE);
        review.setTranscriptsStatus(hasTranscript ? ChecklistStatus.YES : ChecklistStatus.NOT_APPLICABLE);
        review.setKeyboardNavigationStatus(keyboardNav ? ChecklistStatus.YES : ChecklistStatus.UNKNOWN);
        review.setAltTextStatus(altText ? ChecklistStatus.YES : ChecklistStatus.NOT_APPLICABLE);
        review.setColorContrastStatus(contrast ? ChecklistStatus.YES : ChecklistStatus.UNKNOWN);
        review.setAccessibleFormatStatus(accessibleFormat ? ChecklistStatus.YES : ChecklistStatus.NO);
        review.setDecision(ResourceStatus.APPROVED);
        review.setFeedback("Verified complete metadata and accessible format for learners.");
        review.setReviewedAt(now);
        reviewRepository.save(review);

        return saved;
    }
}
    
