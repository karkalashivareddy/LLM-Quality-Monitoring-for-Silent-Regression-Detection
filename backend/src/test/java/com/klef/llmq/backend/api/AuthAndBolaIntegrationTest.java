package com.klef.llmq.backend.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.repository.UserRepository;
import com.klef.llmq.backend.support.AbstractIntegrationTest;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@AutoConfigureMockMvc
class AuthAndBolaIntegrationTest extends AbstractIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper om;
    @Autowired UserRepository users;
    @Autowired PasswordEncoder passwordEncoder;

    @BeforeEach
    void setup() {
        users.deleteAll();
        Instant now = Instant.now();
        users.save(new User(User.newId(), "a@example.com", passwordEncoder.encode("password123"), Role.ADMIN, UserStatus.ACTIVE, now));
        users.save(new User(User.newId(), "b@example.com", passwordEncoder.encode("password123"), Role.ADMIN, UserStatus.ACTIVE, now));
    }

    @Test
    void loginRefreshAndBolaProtection() throws Exception {
        String tokenA = login("a@example.com");
        String tokenB = login("b@example.com");
        String slug = "p1-" + UUID.randomUUID().toString().substring(0, 8);

        MvcResult created = mvc.perform(post("/api/v1/projects")
                .header("Authorization", "Bearer " + tokenA)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"P1\",\"slug\":\"" + slug + "\",\"description\":\"d\"}"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").exists())
            .andReturn();
        String projectId = om.readTree(created.getResponse().getContentAsString()).get("id").asText();

        mvc.perform(get("/api/v1/projects/" + projectId).header("Authorization", "Bearer " + tokenA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.slug").value(slug));

        mvc.perform(get("/api/v1/projects/" + projectId).header("Authorization", "Bearer " + tokenB))
            .andExpect(status().isForbidden())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));

        mvc.perform(get("/api/v1/me").header("Authorization", "Bearer " + tokenA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value("a@example.com"));
    }

    @Test
    void loginSetsRefreshCookieAndRefreshWorks() throws Exception {
        MvcResult login = mvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"a@example.com\",\"password\":\"password123\"}"))
            .andExpect(status().isOk())
            .andExpect(header().exists("Set-Cookie"))
            .andExpect(jsonPath("$.accessToken").exists())
            .andReturn();
        String cookie = login.getResponse().getHeader("Set-Cookie");
        assertThat(cookie).contains("llmq_refresh=");
        assertThat(cookie).contains("HttpOnly");
        assertThat(cookie).contains("SameSite=Strict");

        mvc.perform(post("/api/v1/auth/refresh").cookie(login.getResponse().getCookie("llmq_refresh"))
                .header("Origin", "http://localhost:5173"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.accessToken").exists());
    }

    private String login(String email) throws Exception {
        MvcResult res = mvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"password123\"}"))
            .andExpect(status().isOk())
            .andReturn();
        JsonNode body = om.readTree(res.getResponse().getContentAsString());
        return body.get("accessToken").asText();
    }
}
