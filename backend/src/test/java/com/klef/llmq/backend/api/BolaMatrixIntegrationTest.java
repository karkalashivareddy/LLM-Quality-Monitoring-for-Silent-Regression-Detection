package com.klef.llmq.backend.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.repository.ProjectRepository;
import com.klef.llmq.backend.repository.RefreshTokenRepository;
import com.klef.llmq.backend.repository.UserRepository;
import com.klef.llmq.backend.support.AbstractIntegrationTest;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;

@AutoConfigureMockMvc
class BolaMatrixIntegrationTest extends AbstractIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper om;
    @Autowired UserRepository users;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired RefreshTokenRepository refreshTokens;
    @Autowired ProjectRepository projects;
    @Autowired ProjectMemberRepository members;

    String projectId;

    @BeforeEach
    void setup() throws Exception {
        refreshTokens.deleteAll(); members.deleteAll(); projects.deleteAll(); users.deleteAll();
        Instant now = Instant.now();
        users.save(new User(User.newId(), "a@example.com", passwordEncoder.encode("password123"), Role.ADMIN, UserStatus.ACTIVE, now));
        users.save(new User(User.newId(), "b@example.com", passwordEncoder.encode("password123"), Role.ADMIN, UserStatus.ACTIVE, now));
        String tokenA = login("a@example.com");
        MvcResult created = mvc.perform(post("/api/v1/projects")
                .header("Authorization", "Bearer " + tokenA)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"P1\",\"slug\":\"p1\",\"description\":\"d\"}"))
            .andExpect(status().isCreated()).andReturn();
        projectId = om.readTree(created.getResponse().getContentAsString()).get("id").asText();
    }

    @Test
    void unauthenticatedGets401() throws Exception {
        mvc.perform(get("/api/v1/projects/" + projectId)).andExpect(status().isUnauthorized());
    }

    @Test
    void oversizedRunPageIsCapped() throws Exception {
        String token = login("a@example.com");
        MvcResult result = mvc.perform(get("/api/v1/projects/" + projectId + "/runs?size=1000")
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk()).andReturn();
        org.junit.jupiter.api.Assertions.assertEquals(100,
                om.readTree(result.getResponse().getContentAsString()).get("size").asInt());
    }

    @Test
    void otherUserGets403() throws Exception {
        String tokenB = login("b@example.com");
        mvc.perform(get("/api/v1/projects/" + projectId).header("Authorization", "Bearer " + tokenB))
            .andExpect(status().isForbidden());
    }

    @Test
    void invalidJwtGets401() throws Exception {
        mvc.perform(get("/api/v1/projects/" + projectId).header("Authorization", "Bearer bad.token.here"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void unknownRouteIsNotPubliclyServed() throws Exception {
        mvc.perform(get("/internal/unknown"))
            .andExpect(status().isUnauthorized())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
    }

    @Test
    void viewerCannotCreateDatasetVersion() throws Exception {
        Instant now = Instant.now();
        String viewerId = User.newId();
        users.save(new User(viewerId, "viewer@example.com", passwordEncoder.encode("password123"),
                Role.ADMIN, UserStatus.ACTIVE, now));
        members.save(new ProjectMember(ProjectMember.newId(), projectId, viewerId, Role.VIEWER, now));
        String viewerToken = login("viewer@example.com");

        mvc.perform(post("/api/v1/projects/" + projectId + "/datasets/missing-dataset/versions")
                .header("Authorization", "Bearer " + viewerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"description\":\"viewer write attempt\",\"items\":[{\"input\":\"valid item\",\"expectedOutput\":\"expected\",\"rubric\":\"check\",\"tags\":[]}]}"))
            .andExpect(status().isForbidden());
    }

    private String login(String email) throws Exception {
        MvcResult res = mvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"password123\"}"))
            .andExpect(status().isOk()).andReturn();
        JsonNode body = om.readTree(res.getResponse().getContentAsString());
        return body.get("accessToken").asText();
    }
}
