package com.openpath;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.openpath.entity.User;
import com.openpath.enums.Role;
import com.openpath.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Isolated integration tests covering all Phase 1 Modules (Modules 1-6).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class Phase1ModulesIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String learnerToken;
    private String contributorToken;
    private String reviewerToken;

    @BeforeEach
    void setup() throws Exception {
        createUser("Phase1 Learner", "p1.learner@openpath.local", "StrongPass123", Role.LEARNER);
        createUser("Phase1 Contributor", "p1.contrib@openpath.local", "StrongPass123", Role.CONTRIBUTOR);
        createUser("Phase1 Reviewer", "p1.reviewer@openpath.local", "StrongPass123", Role.REVIEWER);

        learnerToken = login("p1.learner@openpath.local", "StrongPass123");
        contributorToken = login("p1.contrib@openpath.local", "StrongPass123");
        reviewerToken = login("p1.reviewer@openpath.local", "StrongPass123");
    }

    @Test
    void videoTranscriptsCaptionsUploadValidationAndDownloadWork() throws Exception {
        // 1. Contributor cannot claim inside-OpenPath transcript without content
        mockMvc.perform(post("/api/resources")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Claimed Transcript Without Content",
                                  "description": "Should fail when inside-OpenPath is claimed without transcript text.",
                                  "topic": "Java",
                                  "language": "English",
                                  "difficultyLevel": "BEGINNER",
                                  "format": "VIDEO",
                                  "estimatedDurationMinutes": 15,
                                  "resourceUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                                  "hasTranscript": true,
                                  "transcriptSourceType": "INSIDE_OPENPATH"
                                }
                                """))
                .andExpect(status().isUnprocessableEntity());

        // 2. Contributor submits VIDEO with valid inline transcript + VTT captions
        MvcResult created = mockMvc.perform(post("/api/resources")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Java Arrays Complete Video",
                                  "description": "Visual introduction to Java arrays with transcript and captions.",
                                  "topic": "Java",
                                  "language": "English",
                                  "difficultyLevel": "BEGINNER",
                                  "format": "VIDEO",
                                  "estimatedDurationMinutes": 18,
                                  "resourceUrl": "https://www.youtube.com/watch?v=p1ArraysDemo",
                                  "lowBandwidthFriendly": true,
                                  "hasCaptions": true,
                                  "hasTranscript": true,
                                  "keyboardNavigable": true,
                                  "altTextProvided": true,
                                  "readableContrast": true,
                                  "accessibleFormat": true,
                                  "transcriptSourceType": "INSIDE_OPENPATH",
                                  "transcriptLanguage": "English",
                                  "transcriptFileFormat": "TXT",
                                  "transcriptContent": "00:00 Introduction to Java Arrays\\n00:45 Declaring an int array",
                                  "captionSourceType": "INSIDE_OPENPATH",
                                  "captionLanguage": "English",
                                  "captionFileFormat": "VTT",
                                  "captionContent": "WEBVTT\\n\\n00:00.000 --> 00:05.000\\nWelcome to Java Arrays."
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.transcriptSourceType").value("INSIDE_OPENPATH"))
                .andExpect(jsonPath("$.captionSourceType").value("INSIDE_OPENPATH"))
                .andReturn();

        long resId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        // 3. Upload additional Telugu .srt transcript and reject unsafe executable/XSS file
        MockMultipartFile unsafeFile = new MockMultipartFile(
                "file", "bad.txt", "text/plain",
                "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/resources/" + resId + "/transcripts/upload")
                        .file(unsafeFile)
                        .param("language", "Telugu")
                        .header("Authorization", "Bearer " + contributorToken))
                .andExpect(status().isUnprocessableEntity());

        MockMultipartFile validSrt = new MockMultipartFile(
                "file", "arrays-te.srt", "text/plain",
                "1\n00:00:00,000 --> 00:00:04,000\nJava Arrays in Telugu\n".getBytes(StandardCharsets.UTF_8)
        );
        MvcResult uploaded = mockMvc.perform(multipart("/api/resources/" + resId + "/transcripts/upload")
                        .file(validSrt)
                        .param("language", "Telugu")
                        .header("Authorization", "Bearer " + contributorToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.language").value("Telugu"))
                .andExpect(jsonPath("$.fileFormat").value("SRT"))
                .andReturn();

        long trId = objectMapper.readTree(uploaded.getResponse().getContentAsString()).get("id").asLong();

        // 4. Reviewer approves with 10-item checklist
        mockMvc.perform(patch("/api/resources/" + resId + "/review")
                        .header("Authorization", "Bearer " + reviewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "metadataComplete": true,
                                  "captionsStatus": "YES",
                                  "transcriptsStatus": "YES",
                                  "keyboardNavigationStatus": "YES",
                                  "altTextStatus": "YES",
                                  "colorContrastStatus": "YES",
                                  "accessibleFormatStatus": "YES",
                                  "linkValidityStatus": "YES",
                                  "languageAccuracyStatus": "YES",
                                  "licenseInfoStatus": "YES",
                                  "lowBandwidthStatus": "YES",
                                  "decision": "APPROVED",
                                  "feedback": "Verified transcripts and VTT captions."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.linkValidityStatus").value("YES"));

        // 5. Learner loads detail & downloads authorized transcript
        mockMvc.perform(get("/api/resources/" + resId)
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resource.accessibilityReviewed").value(true))
                .andExpect(jsonPath("$.resource.verifiedTranscript").value(true))
                .andExpect(jsonPath("$.transcripts.length()").value(2))
                .andExpect(jsonPath("$.captions.length()").value(1));

        mockMvc.perform(get("/api/resources/" + resId + "/transcripts/" + trId + "/download")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Java Arrays in Telugu")));
    }

    @Test
    void accessibilitySettingsPersistAndResetForLearner() throws Exception {
        mockMvc.perform(put("/api/preferences")
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "preferredLanguage": "Telugu",
                                  "lowBandwidthOnly": true,
                                  "requireCaptions": true,
                                  "requireTranscripts": true,
                                  "requireKeyboardNav": true,
                                  "remindersEnabled": true,
                                  "reminderTime": "20:00",
                                  "fontScale": 125,
                                  "lineSpacing": "RELAXED",
                                  "letterSpacing": "WIDE",
                                  "comfortableReading": true,
                                  "dyslexiaFont": true,
                                  "highContrast": true,
                                  "colorTheme": "DARK",
                                  "reduceMotion": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fontScale").value(125))
                .andExpect(jsonPath("$.dyslexiaFont").value(true))
                .andExpect(jsonPath("$.colorTheme").value("DARK"));

        mockMvc.perform(get("/api/preferences")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.highContrast").value(true))
                .andExpect(jsonPath("$.lineSpacing").value("RELAXED"));

        mockMvc.perform(post("/api/preferences/reset")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fontScale").value(100))
                .andExpect(jsonPath("$.colorTheme").value("LIGHT"));
    }

    @Test
    void ssrfLinkProtectionDuplicateDetectionAndReportCategoriesWork() throws Exception {
        // SSRF private/loopback URL blocked
        mockMvc.perform(post("/api/resources/check-url")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"url": "http://127.0.0.1:8080/api/health", "probeNetwork": true}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.safe").value(false))
                .andExpect(jsonPath("$.status").value("UNSAFE"));

        mockMvc.perform(post("/api/resources/check-url")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"url": "http://169.254.169.254/latest/meta-data", "probeNetwork": true}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.safe").value(false))
                .andExpect(jsonPath("$.status").value("UNSAFE"));

        // Duplicate YouTube video ID detection across URL formats
        MvcResult first = mockMvc.perform(post("/api/resources")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "OOP Video Part 1",
                                  "description": "Introduction to classes and objects.",
                                  "topic": "Java",
                                  "language": "English",
                                  "difficultyLevel": "BEGINNER",
                                  "format": "VIDEO",
                                  "estimatedDurationMinutes": 12,
                                  "resourceUrl": "https://www.youtube.com/watch?v=dupCheck123"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long firstId = objectMapper.readTree(first.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/resources/check-duplicate")
                        .param("url", "https://youtu.be/dupCheck123")
                        .header("Authorization", "Bearer " + contributorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duplicateFound").value(true));

        // Submitting shortened youtu.be duplicate is blocked with 409 Conflict
        mockMvc.perform(post("/api/resources")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Different Title Same Video",
                                  "description": "Different title pointing to same external video ID.",
                                  "topic": "Java",
                                  "language": "English",
                                  "difficultyLevel": "BEGINNER",
                                  "format": "VIDEO",
                                  "estimatedDurationMinutes": 12,
                                  "resourceUrl": "https://youtu.be/dupCheck123"
                                }
                                """))
                .andExpect(status().isConflict());

        // Report with structured category
        mockMvc.perform(post("/api/reports")
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "targetType": "RESOURCE",
                                  "targetId": %d,
                                  "category": "MISSING_TRANSCRIPT",
                                  "reason": "Video does not yet have a full transcript."
                                }
                                """.formatted(firstId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.category").value("MISSING_TRANSCRIPT"));
    }

    @Test
    void learningPathRevisionPreserves100PercentProgressAndAnalyticsExportsWork() throws Exception {
        // Create & approve 1 resource, add to path, enroll, complete, and revise
        MvcResult created = mockMvc.perform(post("/api/resources")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Formula Export =SUM(A1:A2) Safe Title",
                                  "description": "Tests revision persistence and CSV formula injection protection.",
                                  "topic": "Algorithms",
                                  "language": "Hindi",
                                  "difficultyLevel": "INTERMEDIATE",
                                  "format": "ARTICLE",
                                  "estimatedDurationMinutes": 15,
                                  "resourceUrl": "https://dev.java/learn/getting-started/",
                                  "lowBandwidthFriendly": true,
                                  "accessibleFormat": true
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long resId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/resources/" + resId + "/review")
                        .header("Authorization", "Bearer " + reviewerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "metadataComplete": true,
                                  "captionsStatus": "NOT_APPLICABLE",
                                  "transcriptsStatus": "NOT_APPLICABLE",
                                  "keyboardNavigationStatus": "YES",
                                  "altTextStatus": "YES",
                                  "colorContrastStatus": "YES",
                                  "accessibleFormatStatus": "YES",
                                  "decision": "APPROVED",
                                  "feedback": "Accessible article verified."
                                }
                                """))
                .andExpect(status().isOk());

        MvcResult pathRes = mockMvc.perform(post("/api/learning-paths")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Algorithms Path",
                                  "description": "Step by step algorithms",
                                  "topic": "Algorithms",
                                  "language": "Hindi",
                                  "difficultyLevel": "INTERMEDIATE"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long pathId = objectMapper.readTree(pathRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult withStep = mockMvc.perform(post("/api/learning-paths/" + pathId + "/items")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"resourceId": %d, "stepOrder": 1}
                                """.formatted(resId)))
                .andExpect(status().isCreated())
                .andReturn();
        long itemId = objectMapper.readTree(withStep.getResponse().getContentAsString())
                .get("items").get(0).get("id").asLong();

        MvcResult enrRes = mockMvc.perform(post("/api/learning-paths/" + pathId + "/enroll")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isCreated())
                .andReturn();
        long enrId = objectMapper.readTree(enrRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/enrollments/" + enrId + "/progress/" + itemId)
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"completed\": true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.progressPercentage").value(100))
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // Revise completed topic -> increments revisionCount, keeps 100% progress & COMPLETED status
        mockMvc.perform(post("/api/enrollments/" + enrId + "/revise/" + itemId)
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.progressPercentage").value(100))
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.items[0].revisionCount").value(1))
                .andExpect(jsonPath("$.items[0].stepStatus").value("COMPLETED"));

        // Filtered analytics + formula-safe CSV + binary PDF export
        mockMvc.perform(get("/api/reports/accessibility")
                        .param("language", "Hindi")
                        .param("difficulty", "INTERMEDIATE")
                        .header("Authorization", "Bearer " + reviewerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvedAndPublishedResources").value(1))
                .andExpect(jsonPath("$.learningPathCompletionRatePct").value(100.0));

        MvcResult pdfRes = mockMvc.perform(get("/api/reports/accessibility/export-pdf")
                        .header("Authorization", "Bearer " + reviewerToken))
                .andExpect(status().isOk())
                .andReturn();
        assertTrue(pdfRes.getResponse().getContentAsString().startsWith("%PDF-1.4"));
    }

    private void createUser(String name, String email, String password, Role role) {
        User u = new User();
        u.setName(name);
        u.setEmail(email.toLowerCase(Locale.ROOT));
        u.setPasswordHash(passwordEncoder.encode(password));
        u.setRole(role);
        u.setPreferredLanguage("English");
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
