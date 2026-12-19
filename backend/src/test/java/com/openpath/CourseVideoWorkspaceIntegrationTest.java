package com.openpath;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.openpath.entity.AccessibilityReview;
import com.openpath.entity.LearningPath;
import com.openpath.entity.LearningResource;
import com.openpath.entity.User;
import com.openpath.enums.ChecklistStatus;
import com.openpath.enums.DifficultyLevel;
import com.openpath.enums.ResourceFormat;
import com.openpath.enums.ResourceStatus;
import com.openpath.enums.Role;
import com.openpath.repository.AccessibilityReviewRepository;
import com.openpath.repository.LearningPathRepository;
import com.openpath.repository.LearningResourceRepository;
import com.openpath.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Set;

import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CourseVideoWorkspaceIntegrationTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired UserRepository userRepository;
    @Autowired LearningResourceRepository resourceRepository;
    @Autowired AccessibilityReviewRepository reviewRepository;
    @Autowired LearningPathRepository pathRepository;
    @Autowired com.openpath.repository.VideoWatchProgressRepository watchProgressRepository;
    @Autowired com.openpath.repository.ResourceViewRepository resourceViewRepository;
    @Autowired PasswordEncoder passwordEncoder;

    @AfterEach
    void cleanupTestRows() {
        watchProgressRepository.deleteAll();
        resourceViewRepository.deleteAll();
        reviewRepository.deleteAll();
        pathRepository.deleteAll();
        resourceRepository.deleteAll();
    }

    private String loginLearner(String email) throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Course Learner\",\"email\":\"" + email + "\",\"password\":\"StrongPass123!\",\"role\":\"LEARNER\",\"preferredLanguage\":\"Telugu\"}"))
                .andExpect(status().isCreated());
        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"StrongPass123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(login.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void videoWorkspaceCurriculumResumeAndManualCompletionWorkCleanly() throws Exception {
        User contrib = new User();
        contrib.setName("Course Contrib");
        contrib.setEmail("course.contrib@openpath.test");
        contrib.setPasswordHash(passwordEncoder.encode("StrongPass123!"));
        contrib.setRole(Role.CONTRIBUTOR);
        contrib.setPreferredLanguage("English");
        contrib.addRole(Role.CONTRIBUTOR);
        contrib = userRepository.save(contrib);

        User rev = new User();
        rev.setName("Course Reviewer");
        rev.setEmail("course.rev@openpath.test");
        rev.setPasswordHash(passwordEncoder.encode("StrongPass123!"));
        rev.setRole(Role.REVIEWER);
        rev.setPreferredLanguage("English");
        rev.addRole(Role.REVIEWER);
        rev = userRepository.save(rev);

        LearningResource pdf = new LearningResource();
        pdf.setContributor(contrib);
        pdf.setReviewer(rev);
        pdf.setTitle("Python Test Course Notes");
        pdf.setDescription("50-page test notes");
        pdf.setTopic("Python Programming");
        pdf.setSubject("Python Programming");
        pdf.setResourceCategory("Handwritten-Style Course Notes");
        pdf.setLanguage("English");
        pdf.setDifficultyLevel(DifficultyLevel.BEGINNER);
        pdf.setFormat(ResourceFormat.PDF);
        pdf.setSubmissionMethod("OPENPATH_NOTEBOOK");
        pdf.setEstimatedDurationMinutes(150);
        pdf.setResourceUrl("/courses/python-programming-notes.pdf");
        pdf.setCourseSlug("python-test-slug");
        pdf.setPageCount(50);
        pdf.setStatus(ResourceStatus.APPROVED);
        pdf.setPublished(true);
        pdf = resourceRepository.save(pdf);

        LearningResource v1 = saveApprovedVideo(contrib, rev, "Lecture 1 Variables", "https://www.youtube.com/watch?v=JP7ITIXGpHk", "python-test-slug", 1, "Intro", pdf.getId());
        LearningResource v2 = saveApprovedVideo(contrib, rev, "Lecture 2 Loops", "https://www.youtube.com/watch?v=-7xg8pGcP6w", "python-test-slug", 2, "Loops", pdf.getId());

        LearningPath path = new LearningPath();
        path.setCreator(contrib);
        path.setTitle("Python Test Path");
        path.setDescription("Ordered path");
        path.setTopic("Python Programming");
        path.setLanguage("English");
        path.setDifficultyLevel(DifficultyLevel.BEGINNER);
        path.setPublished(true);
        pathRepository.save(path);

        String learnerJwt = loginLearner("video.learner@openpath.test");

        // Opening workspace MUST return curriculum with 2 lectures, nextLectureId = v2, and manuallyCompleted = false
        mockMvc.perform(get("/api/resources/" + v1.getId() + "/video-workspace")
                        .header("Authorization", "Bearer " + learnerJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nextLectureId", is(v2.getId().intValue())))
                .andExpect(jsonPath("$.notesResourceId", is(pdf.getId().intValue())))
                .andExpect(jsonPath("$.curriculum.length()", is(2)))
                .andExpect(jsonPath("$.watchProgress.manuallyCompleted", is(false)));

        // Saving resume timestamp 75s without manuallyCompleted leaves completion FALSE (never auto-completes on watch/open)
        mockMvc.perform(put("/api/resources/" + v1.getId() + "/video-progress")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lastPositionSeconds\":75,\"durationSeconds\":600}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lastPositionSeconds", is(75)))
                .andExpect(jsonPath("$.manuallyCompleted", is(false)));

        // Explicit manual completion marks lecture complete
        mockMvc.perform(put("/api/resources/" + v1.getId() + "/video-progress")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lastPositionSeconds\":75,\"durationSeconds\":600,\"manuallyCompleted\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.manuallyCompleted", is(true)));

        // Video AI consent check blocks without consent -> 422, returns honest response with consent when API key empty in test profile
        mockMvc.perform(post("/api/ai/video-assist")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"resourceId\":" + v1.getId() + ",\"currentTimeSeconds\":75,\"question\":\"Explain loops\",\"consentGranted\":false}"))
                .andExpect(status().isUnprocessableEntity());

        MvcResult aiOk = mockMvc.perform(post("/api/ai/video-assist")
                        .header("Authorization", "Bearer " + learnerJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"resourceId\":" + v1.getId() + ",\"currentTimeSeconds\":75,\"targetLanguage\":\"Telugu\",\"question\":\"Explain loops\",\"consentGranted\":true}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode aiJson = objectMapper.readTree(aiOk.getResponse().getContentAsString());
        org.junit.jupiter.api.Assertions.assertFalse(aiJson.get("hasVerifiedTranscriptContext").asBoolean());
    }

    private LearningResource saveApprovedVideo(User c, User r, String title, String url, String slug, int ch, String chTitle, Long notesId) {
        LearningResource res = new LearningResource();
        res.setContributor(c);
        res.setReviewer(r);
        res.setTitle(title);
        res.setDescription("Verified educational video lecture for " + chTitle);
        res.setTopic("Python Programming");
        res.setSubject("Python Programming");
        res.setLanguage("English");
        res.setDifficultyLevel(DifficultyLevel.BEGINNER);
        res.setFormat(ResourceFormat.VIDEO);
        res.setEstimatedDurationMinutes(20);
        res.setResourceUrl(url);
        res.setEducatorName("CS50");
        res.setCourseSlug(slug);
        res.setChapterNumber(ch);
        res.setChapterTitle(chTitle);
        res.setPdfPageStart(1);
        res.setPdfPageEnd(5);
        res.setNotesResourceId(notesId);
        res.setStatus(ResourceStatus.APPROVED);
        res.setPublished(true);
        res.setReviewedAt(LocalDateTime.now());
        LearningResource saved = resourceRepository.save(res);

        AccessibilityReview rev = new AccessibilityReview();
        rev.setResource(saved);
        rev.setReviewer(r);
        rev.setMetadataComplete(true);
        rev.setCaptionsStatus(ChecklistStatus.YES);
        rev.setTranscriptsStatus(ChecklistStatus.NOT_APPLICABLE);
        rev.setKeyboardNavigationStatus(ChecklistStatus.YES);
        rev.setAltTextStatus(ChecklistStatus.YES);
        rev.setColorContrastStatus(ChecklistStatus.YES);
        rev.setAccessibleFormatStatus(ChecklistStatus.NOT_APPLICABLE);
        rev.setDecision(ResourceStatus.APPROVED);
        rev.setFeedback("Approved video test");
        rev.setReviewedAt(LocalDateTime.now());
        reviewRepository.save(rev);
        return saved;
    }
}
