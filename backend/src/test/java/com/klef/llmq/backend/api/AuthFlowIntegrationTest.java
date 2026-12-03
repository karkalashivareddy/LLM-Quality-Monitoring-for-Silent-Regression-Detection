package com.klef.llmq.backend.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.klef.llmq.backend.domain.AuditLog;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.RefreshToken;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.repository.AuditLogRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.repository.ProjectRepository;
import com.klef.llmq.backend.repository.RefreshTokenRepository;
import com.klef.llmq.backend.repository.UserRepository;
import com.klef.llmq.backend.service.AuthService;
import com.klef.llmq.backend.support.AbstractIntegrationTest;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@AutoConfigureMockMvc
class AuthFlowIntegrationTest extends AbstractIntegrationTest {
    private static final String ALLOWED_ORIGIN = "http://localhost:5173";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper om;
    @Autowired UserRepository users;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired RefreshTokenRepository refreshTokens;
    @Autowired ProjectRepository projects;
    @Autowired ProjectMemberRepository members;
    @Autowired AuditLogRepository auditLogs;
    @Autowired AuthService authService;

    @BeforeEach
    void setup() {
        refreshTokens.deleteAll();
        members.deleteAll();
        projects.deleteAll();
        auditLogs.deleteAll();
        users.deleteAll();
        Instant now = Instant.now();
        users.save(new User(User.newId(), "a@example.com", passwordEncoder.encode("password123"), Role.ADMIN, UserStatus.ACTIVE, now));
        users.save(new User(User.newId(), "disabled@example.com", passwordEncoder.encode("password123"), Role.ADMIN, UserStatus.DISABLED, now));
    }

    @Test
    void loginRejectsBadAndDisabledUsersGenerically() throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"a@example.com\",\"password\":\"wrongpass\"}"))
            .andExpect(status().isUnauthorized())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
            .andExpect(jsonPath("$.detail").value("Invalid credentials"));

        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"disabled@example.com\",\"password\":\"password123\"}"))
            .andExpect(status().isUnauthorized())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
            .andExpect(jsonPath("$.detail").value("Invalid credentials"));

        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"missing@example.com\",\"password\":\"password123\"}"))
            .andExpect(status().isUnauthorized())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
            .andExpect(jsonPath("$.detail").value("Invalid credentials"));

        assertThat(auditLogs.findAll()).anySatisfy(log -> assertThat(log.getAction()).isEqualTo("AUTH_LOGIN_FAILED"));
    }

    @Test
    void refreshRotationAndReuseDetection() throws Exception {
        MvcResult login = loginResult("a@example.com");
        Cookie original = login.getResponse().getCookie("llmq_refresh");

        MvcResult refresh1 = mvc.perform(post("/api/v1/auth/refresh").cookie(original).header("Origin", ALLOWED_ORIGIN))
            .andExpect(status().isOk()).andReturn();
        Cookie rotated = refresh1.getResponse().getCookie("llmq_refresh");
        assertThat(rotated.getValue()).isNotEqualTo(original.getValue());

        mvc.perform(post("/api/v1/auth/refresh").cookie(original).header("Origin", ALLOWED_ORIGIN))
            .andExpect(status().isUnauthorized())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        mvc.perform(post("/api/v1/auth/refresh").cookie(rotated).header("Origin", ALLOWED_ORIGIN))
            .andExpect(status().isUnauthorized());
        assertThat(auditLogs.findAll()).anySatisfy(log -> assertThat(log.getAction()).isEqualTo("AUTH_REFRESH_REUSE_DETECTED"));
    }

    @Test
    void disabledUserCannotUseExistingAccessOrRefreshToken() throws Exception {
        MvcResult login = loginResult("a@example.com");
        Cookie refreshCookie = login.getResponse().getCookie("llmq_refresh");
        String accessToken = om.readTree(login.getResponse().getContentAsString()).get("accessToken").asText();
        User user = users.findByNormalizedEmail("a@example.com").orElseThrow();
        users.save(new User(user.getId(), user.getEmail(), user.getPasswordHash(), Role.ADMIN, UserStatus.DISABLED, Instant.now()));

        mvc.perform(get("/api/v1/me").header("Authorization", "Bearer " + accessToken))
            .andExpect(status().isUnauthorized())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        mvc.perform(post("/api/v1/auth/refresh").cookie(refreshCookie).header("Origin", ALLOWED_ORIGIN))
            .andExpect(status().isUnauthorized());

        RefreshToken stored = refreshTokens.findByTokenHash(tokenHash(refreshCookie.getValue())).orElseThrow();
        assertThat(stored.getRevokedAt()).isNotNull();
        assertThat(auditLogs.findAll()).anySatisfy(log -> assertThat(log.getAction()).isEqualTo("AUTH_REFRESH_DISABLED"));
    }

    @Test
    void logoutRevokesRefreshAndAuditsIt() throws Exception {
        MvcResult login = loginResult("a@example.com");
        Cookie cookie = login.getResponse().getCookie("llmq_refresh");
        mvc.perform(post("/api/v1/auth/logout").cookie(cookie).header("Origin", ALLOWED_ORIGIN))
            .andExpect(status().isOk());
        mvc.perform(post("/api/v1/auth/refresh").cookie(cookie).header("Origin", ALLOWED_ORIGIN))
            .andExpect(status().isUnauthorized());
        assertThat(auditLogs.findAll()).anySatisfy(log -> assertThat(log.getAction()).isEqualTo("AUTH_LOGOUT"));
    }

    @Test
    void refreshRejectsMissingOrDisallowedOrigin() throws Exception {
        MvcResult login = loginResult("a@example.com");
        Cookie cookie = login.getResponse().getCookie("llmq_refresh");

        mvc.perform(post("/api/v1/auth/refresh").cookie(cookie))
            .andExpect(status().isForbidden())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        mvc.perform(post("/api/v1/auth/refresh").cookie(cookie).header("Origin", "https://attacker.example"))
            .andExpect(status().isForbidden())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        mvc.perform(post("/api/v1/auth/refresh").cookie(cookie).header("Referer", ALLOWED_ORIGIN + "/page"))
            .andExpect(status().isOk());
    }

    @Test
    void expiredRefreshTokenIsRejectedAndAudited() throws Exception {
        String raw = "expired-refresh-token";
        String userId = users.findByNormalizedEmail("a@example.com").orElseThrow().getId();
        refreshTokens.save(new RefreshToken(RefreshToken.newId(), userId, tokenHash(raw), "expired-family",
            Instant.now().minusSeconds(1), null, Instant.now().minusSeconds(60)));

        mvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie("llmq_refresh", raw)).header("Origin", ALLOWED_ORIGIN))
            .andExpect(status().isUnauthorized())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        assertThat(auditLogs.findAll()).anySatisfy(log -> assertThat(log.getAction()).isEqualTo("AUTH_REFRESH_EXPIRED"));
    }

    @Test
    void concurrentRefreshesHaveOneWinnerAndRevokeTheFamilyOnReuse() throws Exception {
        MvcResult login = loginResult("a@example.com");
        String raw = login.getResponse().getCookie("llmq_refresh").getValue();
        int callers = 8;
        ExecutorService executor = Executors.newFixedThreadPool(callers);
        CountDownLatch ready = new CountDownLatch(callers);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<String>> results = new ArrayList<>();
        try {
            for (int i = 0; i < callers; i++) {
                results.add(executor.submit(() -> {
                    ready.countDown();
                    if (!start.await(10, TimeUnit.SECONDS)) throw new IllegalStateException("Refresh start timed out");
                    return authService.refresh(raw, "127.0.0.1", "concurrency-test").refreshToken();
                }));
            }
            assertThat(ready.await(10, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            List<String> successes = new ArrayList<>();
            int failures = 0;
            for (Future<String> result : results) {
                try {
                    successes.add(result.get(30, TimeUnit.SECONDS));
                } catch (ExecutionException e) {
                    assertThat(e.getCause()).isInstanceOf(BadCredentialsException.class);
                    failures++;
                }
            }
            assertThat(successes).hasSize(1);
            assertThat(failures).isEqualTo(callers - 1);
            assertThatThrownBy(() -> authService.refresh(successes.get(0), "127.0.0.1", "concurrency-test"))
                .isInstanceOf(BadCredentialsException.class);
        } finally {
            start.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void loginThrottleReturns429ProblemJson() throws Exception {
        String email = "limited-" + UUID.randomUUID() + "@example.com";
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"email\":\"" + email + "\",\"password\":\"wrong-password\"}"))
                .andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"wrong-password\"}"))
            .andExpect(status().isTooManyRequests())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
    }

    @Test
    void malformedRequestReturns400ProblemJson() throws Exception {
        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON).content("{"))
            .andExpect(status().isBadRequest())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
    }

    @Test
    void missingProjectReturns404ProblemJson() throws Exception {
        String token = login("a@example.com");
        String missingId = UUID.randomUUID().toString();
        String userId = users.findByNormalizedEmail("a@example.com").orElseThrow().getId();
        members.save(new ProjectMember(ProjectMember.newId(), missingId, userId, Role.ADMIN, Instant.now()));
        mvc.perform(get("/api/v1/projects/" + missingId).header("Authorization", "Bearer " + token))
            .andExpect(status().isNotFound())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
    }

    private MvcResult loginResult(String email) throws Exception {
        return mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"password123\"}"))
            .andExpect(status().isOk()).andReturn();
    }

    private String login(String email) throws Exception {
        JsonNode body = om.readTree(loginResult(email).getResponse().getContentAsString());
        return body.get("accessToken").asText();
    }

    private static String tokenHash(String value) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
            .digest(value.getBytes(StandardCharsets.UTF_8)));
    }
}
