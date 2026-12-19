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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Locale;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AiTranslationIntegrationTest {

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

    @BeforeEach
    void setup() throws Exception {
        createUser("Trans Learner", "tr.learner@openpath.local", "StrongPass123", Role.LEARNER, "Telugu");
        createUser("Trans Contributor", "tr.contrib@openpath.local", "StrongPass123", Role.CONTRIBUTOR, "English");
        learnerToken = login("tr.learner@openpath.local", "StrongPass123");
        contributorToken = login("tr.contrib@openpath.local", "StrongPass123");
    }

    @Test
    void requiresLearnerJwtValidatesInputAndHandlesMissingApiKeyHonestly() throws Exception {
        mockMvc.perform(post("/api/ai/translate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "text": "An array stores elements.", "targetLanguage": "Telugu" }
                                """))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/ai/translate")
                        .header("Authorization", "Bearer " + contributorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "text": "An array stores elements.", "targetLanguage": "Telugu" }
                                """))
                .andExpect(status().isForbidden());

        String tooLong = "a".repeat(3005);
        LinkedHashMap<String, Object> overLimit = new LinkedHashMap<>();
        overLimit.put("text", tooLong);
        overLimit.put("targetLanguage", "Telugu");
        mockMvc.perform(post("/api/ai/translate")
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(overLimit)))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/ai/translate")
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "text": "Hello world", "targetLanguage": "Klingon" }
                                """))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(post("/api/ai/translate")
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "text": "public class Main { int x = 5; }",
                                  "sourceLanguage": "Auto",
                                  "targetLanguage": "Telugu",
                                  "actionType": "TRANSLATE"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aiConfigured").value(false))
                .andExpect(jsonPath("$.liveAi").value(false))
                .andExpect(jsonPath("$.translatedOrExplainedText").doesNotExist())
                .andExpect(jsonPath("$.disclaimer").value(containsString("AI_API_KEY")));
    }

    @Test
    void enforcesPerUserRateLimit() throws Exception {
        createUser("Rate Limit Learner", "tr.rate@openpath.local", "StrongPass123", Role.LEARNER, "Hindi");
        String rateToken = login("tr.rate@openpath.local", "StrongPass123");

        String body = """
                { "text": "Loop iterates through items.", "sourceLanguage": "English", "targetLanguage": "Hindi", "actionType": "TRANSLATE" }
                """;
        for (int i = 0; i < 20; i++) {
            mockMvc.perform(post("/api/ai/translate")
                            .header("Authorization", "Bearer " + rateToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(body))
                    .andExpect(status().isOk());
        }

        mockMvc.perform(post("/api/ai/translate")
                        .header("Authorization", "Bearer " + rateToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isTooManyRequests());
    }

    private void createUser(String name, String email, String password, Role role, String preferredLanguage) {
        if (userRepository.existsByEmail(email)) return;
        User u = new User();
        u.setName(name);
        u.setEmail(email.toLowerCase(Locale.ROOT));
        u.setPasswordHash(passwordEncoder.encode(password));
        u.setRole(role);
        u.setPreferredLanguage(preferredLanguage);
        userRepository.save(u);
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(String.format("{\"email\":\"%s\",\"password\":\"%s\"}", email, password)))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }
}
