package com.klef.llmq.backend.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.repo.ProjectMemberRepository;
import com.klef.llmq.backend.repo.ProjectRepository;
import com.klef.llmq.backend.repo.RefreshTokenRepository;
import com.klef.llmq.backend.repo.UserRepository;
import com.klef.llmq.backend.support.AbstractIntegrationTest;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@AutoConfigureMockMvc
class AuthFlowIntegrationTest extends AbstractIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper om;
    @Autowired UserRepository users;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired RefreshTokenRepository refreshTokens;
    @Autowired ProjectRepository projects;
    @Autowired ProjectMemberRepository members;

    @BeforeEach
    void setup() {
        refreshTokens.deleteAll();
        members.deleteAll();
        projects.deleteAll();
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
            .andExpect(jsonPath("$.detail").value("Invalid credentials"));

        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"disabled@example.com\",\"password\":\"password123\"}"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.detail").value("Invalid credentials"));

        mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"missing@example.com\",\"password\":\"password123\"}"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.detail").value("Invalid credentials"));
    }

    @Test
    void refreshRotationAndReuseDetection() throws Exception {
        MvcResult login = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"a@example.com\",\"password\":\"password123\"}"))
            .andExpect(status().isOk()).andReturn();
        var cookie = login.getResponse().getCookie("llmq_refresh");

        MvcResult refresh1 = mvc.perform(post("/api/v1/auth/refresh").cookie(cookie))
            .andExpect(status().isOk()).andReturn();
        var rotated = refresh1.getResponse().getCookie("llmq_refresh");
        assertThat(rotated.getValue()).isNotEqualTo(cookie.getValue());

        // reuse old token should be rejected and revoke family
        mvc.perform(post("/api/v1/auth/refresh").cookie(cookie))
            .andExpect(status().isUnauthorized());

        mvc.perform(post("/api/v1/auth/refresh").cookie(rotated))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void disabledUserCannotUseExistingAccessToken() throws Exception {
        String token = login("a@example.com");
        User user = users.findByEmailIgnoreCase("a@example.com").orElseThrow();
        users.save(new User(user.getId(), user.getEmail(), user.getPasswordHash(), Role.ADMIN, UserStatus.DISABLED, Instant.now()));

        mvc.perform(get("/api/v1/me").header("Authorization", "Bearer " + token))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevokesRefresh() throws Exception {
        MvcResult login = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"a@example.com\",\"password\":\"password123\"}"))
            .andExpect(status().isOk()).andReturn();
        var cookie = login.getResponse().getCookie("llmq_refresh");
        mvc.perform(post("/api/v1/auth/logout").cookie(cookie)).andExpect(status().isOk());
        mvc.perform(post("/api/v1/auth/refresh").cookie(cookie)).andExpect(status().isUnauthorized());
    }

    private String login(String email) throws Exception {
        MvcResult res = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"password123\"}"))
            .andExpect(status().isOk()).andReturn();
        JsonNode body = om.readTree(res.getResponse().getContentAsString());
        return body.get("accessToken").asText();
    }
}

