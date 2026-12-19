package com.openpath;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.openpath.entity.ReviewerInvitationCode;
import com.openpath.entity.User;
import com.openpath.enums.Role;
import com.openpath.repository.ReviewerInvitationCodeRepository;
import com.openpath.repository.UserRepository;
import com.openpath.service.ReviewerInvitationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Day 2 Core Workflow Integration Tests:
 * - Resource submission, validation, review checklist, self-review block, corrections & resubmission
 * - Personalized discovery, recommendations, views, and duplicate-safe bookmarks
 * - Learning path creation, circular/cross-path prerequisite checks, enrollment, and progress tracking
 * - Reviewer SDG analytics and CSV export
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class Day2CoreWorkflowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ReviewerInvitationCodeRepository invitationRepository;

    @Autowired
    private ReviewerInvitationService invitationService;

    private String learnerToken;
    private String otherLearnerToken;
    private String contributorToken;
    private String reviewerToken;

    @BeforeEach
    void setupUsers() throws Exception {
        createUser("Asha Learner", "asha.d2@openpath.local", "StrongPass123", Role.LEARNER, "Telugu");
        createUser("Vikram Learner", "vikram.d2@openpath.local", "StrongPass123", Role.LEARNER, "English");
        createUser("Cody Contributor", "cody.d2@openpath.local", "StrongPass123", Role.CONTRIBUTOR, "English");
        createUser("Riya Reviewer", "riya.d2@openpath.local", "StrongPass123", Role.REVIEWER, "English");

        learnerToken = login("asha.d2@openpath.local", "StrongPass123");
        otherLearnerToken = login("vikram.d2@openpath.local", "StrongPass123");
        contributorToken = login("cody.d2@openpath.local", "StrongPass123");
        reviewerToken = login("riya.d2@openpath.local", "StrongPass123");
    }

    @Test
    void resourceReviewWorkflowAndDiscoveryAndBookmarks() throws Exception {
        // 1. Contributor submits a resource -> starts as PENDING_REVIEW and published=false
        String resourcePayload = """
                {
                  "title": "Telugu Java Loops Guide",
                  "description": "Beginner friendly guide to for, while, and do-while loops in Java.",
                  "topic": "Java",
                  "language": "Telugu",
                  "difficultyLevel": "BEGINNER",
                  "format": "TEXT_TUTORIAL",
                  "estimatedDurationMinutes": 20,
                  "resourceUrl": "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/for.html",
                  "fileSizeKb": 120,
                  "lowBandwidthFriendly": true,
                  "hasCaptions": false,
                  "hasTranscript": true,
                  "keyboardNavigable": true,
                  "altTextProvided": true,
                  "readableContrast": true,
                  "accessibleFormat": true,
                  "accessibilityNotes": "Plain HTML text."
                }
                """;

        MvcResult submitRes = mockMvc.perform(post("/api/resources")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(resourcePayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"))
                .andExpect(jsonPath("$.published").value(false))
                .andReturn();

        long resourceId = objectMapper.readTree(submitRes.getResponse().getContentAsString()).get("id").asLong();

        // 2. Learner cannot see unpublished resource in catalog or detail endpoint
        mockMvc.perform(get("/api/resources")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        mockMvc.perform(get("/api/resources/" + resourceId)
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isForbidden());

        // 3. Contributor cannot review their own resource (even if only REVIEWER role is allowed, check role + ownership)
        mockMvc.perform(patch("/api/resources/" + resourceId + "/review")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "metadataComplete": true,
                                  "captionsStatus": "NOT_APPLICABLE",
                                  "transcriptsStatus": "YES",
                                  "keyboardNavigationStatus": "YES",
                                  "altTextStatus": "YES",
                                  "colorContrastStatus": "YES",
                                  "accessibleFormatStatus": "YES",
                                  "decision": "APPROVED",
                                  "feedback": "Self approve"
                                }
                                """))
                .andExpect(status().isForbidden());

        // 4. Reviewer requests corrections -> status becomes CHANGES_REQUESTED and contributor gets notification
        mockMvc.perform(patch("/api/resources/" + resourceId + "/review")
                        .header("Authorization", "Bearer " + reviewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "metadataComplete": false,
                                  "captionsStatus": "NOT_APPLICABLE",
                                  "transcriptsStatus": "YES",
                                  "keyboardNavigationStatus": "YES",
                                  "altTextStatus": "UNKNOWN",
                                  "colorContrastStatus": "YES",
                                  "accessibleFormatStatus": "YES",
                                  "decision": "CHANGES_REQUESTED",
                                  "feedback": "Please add content license and confirm alt text."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.decision").value("CHANGES_REQUESTED"));

        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + contributorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].type").value("CHANGES_REQUESTED"));

        // 5. Cannot approve without metadataComplete=true (422)
        mockMvc.perform(patch("/api/resources/" + resourceId + "/review")
                        .header("Authorization", "Bearer " + reviewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "metadataComplete": false,
                                  "captionsStatus": "NOT_APPLICABLE",
                                  "transcriptsStatus": "YES",
                                  "keyboardNavigationStatus": "YES",
                                  "altTextStatus": "YES",
                                  "colorContrastStatus": "YES",
                                  "accessibleFormatStatus": "YES",
                                  "decision": "APPROVED",
                                  "feedback": "Trying without metadata check"
                                }
                                """))
                .andExpect(status().isUnprocessableEntity());

        // 6. Contributor edits & resubmits -> status resets to PENDING_REVIEW
        mockMvc.perform(put("/api/resources/" + resourceId)
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(resourcePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING_REVIEW"))
                .andExpect(jsonPath("$.published").value(false));

        // 7. Reviewer approves -> resource becomes published=true
        mockMvc.perform(patch("/api/resources/" + resourceId + "/review")
                        .header("Authorization", "Bearer " + reviewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "metadataComplete": true,
                                  "captionsStatus": "NOT_APPLICABLE",
                                  "transcriptsStatus": "YES",
                                  "keyboardNavigationStatus": "YES",
                                  "altTextStatus": "YES",
                                  "colorContrastStatus": "YES",
                                  "accessibleFormatStatus": "YES",
                                  "decision": "APPROVED",
                                  "feedback": "Verified and ready for learners."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.decision").value("APPROVED"));

        // 8. Learner and public users discover & filter (?language=te&lowBandwidth=true&page=0) + Telugu recommendation + detail + bookmarks
        mockMvc.perform(get("/api/resources?language=Telugu&lowBandwidthOnly=true")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Telugu Java Loops Guide"));

        mockMvc.perform(get("/api/resources?language=te&lowBandwidth=true&page=0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Telugu Java Loops Guide"));

        mockMvc.perform(get("/api/resources/recommendations")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].matchReasons[0]").value(containsString("Telugu")));

        mockMvc.perform(get("/api/resources/" + resourceId)
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resource.viewCount").value(1))
                .andExpect(jsonPath("$.latestReview.decision").value("APPROVED"));

        mockMvc.perform(post("/api/resources/" + resourceId + "/bookmarks")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/resources/" + resourceId + "/bookmarks")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isConflict());

        mockMvc.perform(delete("/api/resources/" + resourceId + "/bookmarks")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk());
    }

    @Test
    void learningPathPrerequisitesEnrollmentProgressAndAnalytics() throws Exception {
        long res1 = createAndApproveResource("Step 1: Java Variables", "Java");
        long res2 = createAndApproveResource("Step 2: Java OOP", "Java");

        // Create learning path
        MvcResult pathRes = mockMvc.perform(post("/api/learning-paths")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Java Core Track",
                                  "description": "Structured beginner Java learning track.",
                                  "topic": "Java",
                                  "language": "English",
                                  "difficultyLevel": "BEGINNER"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long pathId = objectMapper.readTree(pathRes.getResponse().getContentAsString()).get("id").asLong();

        // Add step 1
        MvcResult step1Res = mockMvc.perform(post("/api/learning-paths/" + pathId + "/items")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"resourceId": %d, "stepOrder": 1, "notes": "Basics"}
                                """.formatted(res1)))
                .andExpect(status().isCreated())
                .andReturn();
        long item1Id = objectMapper.readTree(step1Res.getResponse().getContentAsString()).get("items").get(0).get("id").asLong();

        // Add step 2 with prerequisite = step 1
        MvcResult step2Res = mockMvc.perform(post("/api/learning-paths/" + pathId + "/items")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"resourceId": %d, "stepOrder": 2, "prerequisiteItemId": %d, "notes": "OOP"}
                                """.formatted(res2, item1Id)))
                .andExpect(status().isCreated())
                .andReturn();
        long item2Id = objectMapper.readTree(step2Res.getResponse().getContentAsString()).get("items").get(1).get("id").asLong();

        // Self-reference & circular prerequisite must fail (422)
        mockMvc.perform(patch("/api/learning-paths/" + pathId + "/items/" + item1Id + "/prerequisite?prerequisiteItemId=" + item1Id)
                        .header("Authorization", "Bearer " + contributorToken))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(patch("/api/learning-paths/" + pathId + "/items/" + item1Id + "/prerequisite?prerequisiteItemId=" + item2Id)
                        .header("Authorization", "Bearer " + contributorToken))
                .andExpect(status().isUnprocessableEntity());

        // Enroll learner, duplicate enrollment blocked (409)
        MvcResult enrollRes = mockMvc.perform(post("/api/learning-paths/" + pathId + "/enroll")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isCreated())
                .andReturn();
        long enrollmentId = objectMapper.readTree(enrollRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(post("/api/learning-paths/" + pathId + "/enroll")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isConflict());

        // Other learner cannot update Asha's enrollment (403)
        mockMvc.perform(patch("/api/enrollments/" + enrollmentId + "/progress/" + item1Id)
                        .header("Authorization", "Bearer " + otherLearnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"completed\": true}"))
                .andExpect(status().isForbidden());

        // Cannot complete step 2 before prerequisite step 1 (422)
        mockMvc.perform(patch("/api/enrollments/" + enrollmentId + "/progress/" + item2Id)
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"completed\": true}"))
                .andExpect(status().isUnprocessableEntity());

        // Complete step 1 -> 50%
        mockMvc.perform(patch("/api/enrollments/" + enrollmentId + "/progress/" + item1Id)
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"completed\": true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.progressPercentage").value(50))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        // Complete step 2 -> 100% COMPLETED
        mockMvc.perform(patch("/api/enrollments/" + enrollmentId + "/progress/" + item2Id)
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"completed\": true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.progressPercentage").value(100))
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // Reviewer report & CSV export
        mockMvc.perform(get("/api/reports/accessibility")
                        .header("Authorization", "Bearer " + reviewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvedAndPublishedResources").value(2))
                .andExpect(jsonPath("$.totalLearningPathEnrollments").value(1))
                .andExpect(jsonPath("$.learningPathsCompleted").value(1))
                .andExpect(jsonPath("$.totalLearningStepsCompleted").value(2));

        MvcResult csvResult = mockMvc.perform(get("/api/reports/accessibility/export")
                        .header("Authorization", "Bearer " + reviewerToken))
                .andExpect(status().isOk())
                .andReturn();
        assertEquals("text/csv;charset=UTF-8", csvResult.getResponse().getContentType());
    }

    private long createAndApproveResource(String title, String topic) throws Exception {
        String payload = """
                {
                  "title": "%s",
                  "description": "Approved educational step resource for testing.",
                  "topic": "%s",
                  "language": "English",
                  "difficultyLevel": "BEGINNER",
                  "format": "PDF",
                  "estimatedDurationMinutes": 15,
                  "resourceUrl": "/samples/openpath-java-basics-sample.pdf",
                  "fileSizeKb": 180,
                  "lowBandwidthFriendly": true,
                  "hasCaptions": false,
                  "hasTranscript": true,
                  "keyboardNavigable": true,
                  "altTextProvided": true,
                  "readableContrast": true,
                  "accessibleFormat": true
                }
                """.formatted(title, topic);

        MvcResult res = mockMvc.perform(post("/api/resources")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();
        long id = objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/resources/" + id + "/review")
                        .header("Authorization", "Bearer " + reviewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "metadataComplete": true,
                                  "captionsStatus": "NOT_APPLICABLE",
                                  "transcriptsStatus": "YES",
                                  "keyboardNavigationStatus": "YES",
                                  "altTextStatus": "YES",
                                  "colorContrastStatus": "YES",
                                  "accessibleFormatStatus": "YES",
                                  "decision": "APPROVED",
                                  "feedback": "Approved"
                                }
                                """))
                .andExpect(status().isOk());
        return id;
    }

    @Test
    void dualRoleContributorAndReviewerCannotReviewOrApproveOwnResource() throws Exception {
        // Cody Contributor activates REVIEWER using a valid single-use invite
        String invite = "dual-self-review-check-2026";
        ReviewerInvitationCode inviteCode = new ReviewerInvitationCode();
        inviteCode.setCodeHash(invitationService.hashInvitationCode(invite));
        inviteCode.setExpiresAt(java.time.LocalDateTime.now().plusDays(1));
        invitationRepository.save(inviteCode);

        mockMvc.perform(post("/api/auth/roles/activate")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"role":"REVIEWER","invitationCode":"%s"}
                                """.formatted(invite)))
                .andExpect(status().isOk());

        // Submit a resource while active as CONTRIBUTOR
        String resourcePayload = """
                {
                  "title": "Dual Role Self Review Resource",
                  "description": "Tests that holding both Contributor and Reviewer never allows self-approval.",
                  "topic": "Java",
                  "language": "English",
                  "difficultyLevel": "BEGINNER",
                  "format": "ARTICLE",
                  "estimatedDurationMinutes": 20,
                  "resourceUrl": "https://docs.oracle.com/javase/tutorial/",
                  "lowBandwidthFriendly": true,
                  "hasCaptions": false,
                  "hasTranscript": true,
                  "keyboardNavigable": true,
                  "altTextProvided": true,
                  "readableContrast": true,
                  "accessibleFormat": true
                }
                """;
        MvcResult created = mockMvc.perform(post("/api/resources")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(resourcePayload))
                .andExpect(status().isCreated())
                .andReturn();
        long resourceId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        // Switch active role to REVIEWER
        MvcResult switched = mockMvc.perform(post("/api/auth/roles/switch")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"REVIEWER\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String codyAsReviewerToken = objectMapper.readTree(switched.getResponse().getContentAsString()).get("token").asText();

        // Attempt to self-approve -> blocked 403 Forbidden by user ID ownership check
        mockMvc.perform(patch("/api/resources/" + resourceId + "/review")
                        .header("Authorization", "Bearer " + codyAsReviewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "metadataComplete": true,
                                  "captionsStatus": "NOT_APPLICABLE",
                                  "transcriptsStatus": "YES",
                                  "keyboardNavigationStatus": "YES",
                                  "altTextStatus": "YES",
                                  "colorContrastStatus": "YES",
                                  "accessibleFormatStatus": "YES",
                                  "decision": "APPROVED",
                                  "feedback": "Self check"
                                }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value(containsString("cannot review or approve their own resources")));
    }

    private void createUser(String name, String email, String password, Role role, String language) {
        User u = new User();
        u.setName(name);
        u.setEmail(email.toLowerCase(Locale.ROOT));
        u.setPasswordHash(passwordEncoder.encode(password));
        u.setRole(role);
        u.setPreferredLanguage(language);
        userRepository.save(u);
    }

    private String login(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asText();
    }
}
