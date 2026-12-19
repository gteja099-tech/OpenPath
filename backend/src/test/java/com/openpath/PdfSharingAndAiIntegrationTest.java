package com.openpath;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.openpath.entity.User;
import com.openpath.enums.Role;
import com.openpath.repository.UserRepository;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicReference;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class PdfSharingAndAiIntegrationTest {

    private static final AtomicReference<String> LAST_AI_REQUEST = new AtomicReference<>("");
    private static final int STUB_PORT = startStubAiServer();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String contributorToken;
    private String reviewerToken;
    private String learnerToken;

    private static int startStubAiServer() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/v1/chat/completions", exchange -> {
                LAST_AI_REQUEST.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
                String json = """
                        {"choices":[{"message":{"content":"{\\"answer\\":\\"Page 1 explains Java array indexing using int[] nums = new int[3];\\",\\"transcriptText\\":\\"1. Arrays\\\\nint[] nums = new int[3];\\",\\"citedPages\\":[1]}"}}]}
                        """;
                byte[] out = json.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, out.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(out);
                }
            });
            server.start();
            return server.getAddress().getPort();
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }

    @DynamicPropertySource
    static void stubProps(DynamicPropertyRegistry registry) {
        registry.add("app.ai.api-key", () -> "pdf-test-stub-key");
        registry.add("app.ai.api-url", () -> "http://127.0.0.1:" + STUB_PORT + "/v1/chat/completions");
        registry.add("app.ai.model", () -> "gemini-3.1-flash-lite");
    }

    @BeforeEach
    void setup() throws Exception {
        createUser("PDF Contributor", "pdf.contrib@openpath.local", "StrongPass123", Role.CONTRIBUTOR);
        createUser("PDF Reviewer", "pdf.reviewer@openpath.local", "StrongPass123", Role.REVIEWER);
        createUser("PDF Learner", "pdf.learner@openpath.local", "StrongPass123", Role.LEARNER);
        contributorToken = login("pdf.contrib@openpath.local", "StrongPass123");
        reviewerToken = login("pdf.reviewer@openpath.local", "StrongPass123");
        learnerToken = login("pdf.learner@openpath.local", "StrongPass123");
    }

    @Test
    void blocksPlaceholderUrlsAndSupportsFullHandwrittenPdfUploadReviewAndMultimodalAi() throws Exception {
        // 1. Placeholder URLs (example.org / example.com) must be rejected on submit
        mockMvc.perform(post("/api/resources")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Placeholder URL Rejection Test",
                                  "description": "Testing that placeholder example.org domains are blocked cleanly.",
                                  "topic": "Java",
                                  "language": "English",
                                  "difficultyLevel": "BEGINNER",
                                  "format": "PRACTICE",
                                  "estimatedDurationMinutes": 15,
                                  "resourceUrl": "https://example.org/fake-lesson",
                                  "lowBandwidthFriendly": true,
                                  "accessibleFormat": true
                                }
                                """))
                .andExpect(status().isUnprocessableEntity());

        // 2. Non-PDF bytes uploaded as .pdf are rejected (422)
        MockMultipartFile fakePdf = new MockMultipartFile("file", "notes.pdf", "application/pdf", "not-a-pdf".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/resources/upload-pdf")
                        .file(fakePdf)
                        .param("title", "Fake Bytes Notes")
                        .param("description", "Invalid magic bytes test for security.")
                        .param("subject", "Java")
                        .param("ownershipConfirmed", "true")
                        .header("Authorization", "Bearer " + contributorToken))
                .andExpect(status().isUnprocessableEntity());

        // 3. Valid PDF header without ownership confirmation is rejected (422)
        byte[] validPdfBytes = ("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n").getBytes(StandardCharsets.US_ASCII);
        MockMultipartFile realPdf = new MockMultipartFile("file", "java-arrays-handwritten.pdf", "application/pdf", validPdfBytes);

        mockMvc.perform(multipart("/api/resources/upload-pdf")
                        .file(realPdf)
                        .param("title", "Java Arrays Handwritten Notes")
                        .param("description", "Scanned classroom notebook pages explaining array declaration and indexing.")
                        .param("subject", "Java Programming")
                        .param("topic", "Java Arrays")
                        .param("handwritten", "true")
                        .param("ownershipConfirmed", "false")
                        .param("pageCount", "4")
                        .header("Authorization", "Bearer " + contributorToken))
                .andExpect(status().isUnprocessableEntity());

        // 4. Valid handwritten PDF upload succeeds (201)
        MvcResult uploadRes = mockMvc.perform(multipart("/api/resources/upload-pdf")
                        .file(realPdf)
                        .param("title", "Java Arrays Handwritten Notes")
                        .param("description", "Scanned classroom notebook pages explaining array declaration and indexing.")
                        .param("subject", "Java Programming")
                        .param("topic", "Java Arrays")
                        .param("language", "English")
                        .param("handwritten", "true")
                        .param("ownershipConfirmed", "true")
                        .param("pageCount", "4")
                        .header("Authorization", "Bearer " + contributorToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.submissionMethod").value("FILE_UPLOAD"))
                .andExpect(jsonPath("$.handwritten").value(true))
                .andExpect(jsonPath("$.pageCount").value(4))
                .andExpect(jsonPath("$.published").value(false))
                .andReturn();

        Long resId = objectMapper.readTree(uploadRes.getResponse().getContentAsString()).get("id").asLong();

        // 5. Unpublished uploaded PDF is blocked from Learner streaming (403)
        mockMvc.perform(get("/api/resources/" + resId + "/file")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isForbidden());

        // 6. Reviewer can stream unpublished PDF, verify, and approve it
        MvcResult revStream = mockMvc.perform(get("/api/resources/" + resId + "/file")
                        .header("Authorization", "Bearer " + reviewerToken))
                .andExpect(status().isOk())
                .andReturn();
        assertTrue(revStream.getResponse().getContentAsString().startsWith("%PDF-1.4"));

        mockMvc.perform(patch("/api/resources/" + resId + "/review")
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
                                  "linkValidityStatus": "YES",
                                  "languageAccuracyStatus": "YES",
                                  "licenseInfoStatus": "YES",
                                  "lowBandwidthStatus": "YES",
                                  "decision": "APPROVED",
                                  "feedback": "Handwriting is neat and diagrams are clear."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.decision").value("APPROVED"));

        // 7. Learner discovers handwritten PDF via filter & streams PDF bytes cleanly
        mockMvc.perform(get("/api/resources?handwritten=true")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(resId))
                .andExpect(jsonPath("$.content[0].handwritten").value(true));

        mockMvc.perform(get("/api/resources/" + resId + "/file")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk());

        // 8. Consent required before AI PDF assist (422 if consentGranted=false)
        mockMvc.perform(post("/api/ai/pdf-assist")
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "resourceId": %d,
                                  "pageNumber": 1,
                                  "scopeMode": "PAGE",
                                  "actionType": "OCR_TRANSCRIBE",
                                  "consentGranted": false
                                }
                                """.formatted(resId)))
                .andExpect(status().isUnprocessableEntity());

        // 9. Multimodal handwritten image OCR caches transcript & cites Page 1
        String tinyPngB64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
        mockMvc.perform(post("/api/ai/pdf-assist")
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "resourceId": %d,
                                  "pageNumber": 1,
                                  "scopeMode": "PAGE",
                                  "actionType": "OCR_TRANSCRIBE",
                                  "targetLanguage": "Telugu",
                                  "question": "Convert this handwritten page into text",
                                  "imageBase64": "%s",
                                  "imageMimeType": "image/png",
                                  "consentGranted": true
                                }
                                """.formatted(resId, tinyPngB64)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.liveAi").value(true))
                .andExpect(jsonPath("$.usedVisionInput").value(true))
                .andExpect(jsonPath("$.transcriptText").value(containsString("int[] nums")))
                .andExpect(jsonPath("$.citedPages[0]").value(1));

        assertTrue(LAST_AI_REQUEST.get().contains("data:image/png;base64,"));

        // Verify OCR transcript was cached in resource_pdf_pages
        mockMvc.perform(get("/api/resources/" + resId + "/pdf-pages")
                        .header("Authorization", "Bearer " + learnerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].textSource").value("GEMINI_OCR"));
    }

    private void createUser(String name, String email, String password, Role role) {
        if (userRepository.existsByEmail(email)) return;
        User u = new User();
        u.setName(name);
        u.setEmail(email.toLowerCase(Locale.ROOT));
        u.setPasswordHash(passwordEncoder.encode(password));
        u.setRole(role);
        u.setPreferredLanguage("Telugu");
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
