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
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AiTranslationLiveProviderIntegrationTest {

    private static final AtomicReference<String> LAST_REQUEST_BODY = new AtomicReference<>("");
    private static final AtomicInteger MOCK_STATUS = new AtomicInteger(200);
    private static final int STUB_PORT = startStubServer();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String learnerToken;

    private static int startStubServer() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/v1/chat/completions", exchange -> {
                byte[] reqBytes = exchange.getRequestBody().readAllBytes();
                LAST_REQUEST_BODY.set(new String(reqBytes, StandardCharsets.UTF_8));
                int st = MOCK_STATUS.get();
                String json = st == 200
                        ? """
                          {"choices":[{"message":{"content":"{\\"detectedSourceLanguage\\":\\"English\\",\\"result\\":\\"Java లో `class` మరియు `int count = 5;` అంశాలను ఉపయోగిస్తారు.\\"}"}}]}
                          """
                        : """
                          {"error":{"message":"Upstream outage"}}
                          """;
                byte[] out = json.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(st, out.length);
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
    static void aiProps(DynamicPropertyRegistry registry) {
        registry.add("app.ai.api-key", () -> "test-stub-key");
        registry.add("app.ai.api-url", () -> "http://127.0.0.1:" + STUB_PORT + "/v1/chat/completions");
        registry.add("app.ai.model", () -> "gemini-2.5-flash");
    }

    @BeforeEach
    void setup() throws Exception {
        if (!userRepository.existsByEmail("tr.stub.learner@openpath.local")) {
            User u = new User();
            u.setName("Stub Learner");
            u.setEmail("tr.stub.learner@openpath.local");
            u.setPasswordHash(passwordEncoder.encode("StrongPass123"));
            u.setRole(Role.LEARNER);
            u.setPreferredLanguage("Telugu");
            userRepository.save(u);
        }
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"tr.stub.learner@openpath.local\",\"password\":\"StrongPass123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        learnerToken = json.get("token").asText();
    }

    @Test
    void callsConfiguredProviderPreservesCodeContextAndHandlesUpstreamFailure() throws Exception {
        MOCK_STATUS.set(200);
        mockMvc.perform(post("/api/ai/translate")
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "text": "In Java we declare class variables like int count = 5;",
                                  "sourceLanguage": "Auto",
                                  "targetLanguage": "Telugu",
                                  "actionType": "TRANSLATE",
                                  "history": [
                                    { "role": "user", "content": "Translate Java definition into Telugu." }
                                  ]
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.aiConfigured").value(true))
                .andExpect(jsonPath("$.liveAi").value(true))
                .andExpect(jsonPath("$.detectedSourceLanguage").value("English"))
                .andExpect(jsonPath("$.translatedOrExplainedText").value(containsString("int count = 5;")));

        String capturedPayload = LAST_REQUEST_BODY.get();
        assertTrue(capturedPayload.contains("Preserve all programming keywords"));
        assertTrue(capturedPayload.contains("Translate Java definition into Telugu."));

        MOCK_STATUS.set(502);
        mockMvc.perform(post("/api/ai/translate")
                        .header("Authorization", "Bearer " + learnerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "text": "Arrays store fixed-size lists.",
                                  "targetLanguage": "Hindi",
                                  "actionType": "TRANSLATE"
                                }
                                """))
                .andExpect(status().isServiceUnavailable());
    }
}
