package com.klef.llmq.backend.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.klef.llmq.backend.domain.Project;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.repository.ProjectRepository;
import com.klef.llmq.backend.repository.UserRepository;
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
class ProjectAuthorizationIntegrationTest extends AbstractIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired UserRepository users;
    @Autowired ProjectRepository projects;
    @Autowired ProjectMemberRepository members;
    @Autowired PasswordEncoder passwordEncoder;

    private User admin;
    private User editor;
    private User viewer;
    private Project project;

    @BeforeEach
    void setUp() {
        members.deleteAll();
        projects.deleteAll();
        users.deleteAll();
        Instant now = Instant.now();
        admin = saveUser("admin@example.com", Role.ADMIN, now);
        editor = saveUser("editor@example.com", Role.EDITOR, now);
        viewer = saveUser("viewer@example.com", Role.VIEWER, now);
        project = projects.save(new Project(Project.newId(), "Role test", "role-test", null, now));
        members.save(new ProjectMember(ProjectMember.newId(), project.getId(), admin.getId(), Role.ADMIN, now));
        members.save(new ProjectMember(ProjectMember.newId(), project.getId(), editor.getId(), Role.EDITOR, now));
        members.save(new ProjectMember(ProjectMember.newId(), project.getId(), viewer.getId(), Role.VIEWER, now));
    }

    @Test
    void projectReadAllowsEachMemberRoleAndCreationRequiresAccountAdmin() throws Exception {
        for (User member : new User[] {admin, editor, viewer}) {
            mvc.perform(get("/api/v1/projects/" + project.getId())
                    .header("Authorization", "Bearer " + login(member.getEmail())))
                .andExpect(status().isOk());
        }

        mvc.perform(post("/api/v1/projects").header("Authorization", "Bearer " + login(editor.getEmail()))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Denied\",\"slug\":\"denied\"}"))
            .andExpect(status().isForbidden())
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));

        mvc.perform(post("/api/v1/projects").header("Authorization", "Bearer " + login(admin.getEmail()))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Created\",\"slug\":\"created\"}"))
            .andExpect(status().isCreated());

        User nonMember = saveUser("other@example.com", Role.ADMIN, Instant.now());
        mvc.perform(get("/api/v1/projects/" + project.getId())
                .header("Authorization", "Bearer " + login(nonMember.getEmail())))
            .andExpect(status().isForbidden());
    }

    private User saveUser(String email, Role role, Instant now) {
        return users.save(new User(User.newId(), email, passwordEncoder.encode("password123"), role, UserStatus.ACTIVE, now));
    }

    private String login(String email) throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"password123\"}"))
            .andExpect(status().isOk()).andReturn();
        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        return body.get("accessToken").asText();
    }
}
