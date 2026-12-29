package com.klef.llmq.backend.api;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.AuditLog;
import com.klef.llmq.backend.domain.Project;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.repository.AuditLogRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.repository.ProjectRepository;
import com.klef.llmq.backend.repository.UserRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import com.klef.llmq.backend.service.ProjectService;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

class ProjectControllerTest {
    private ProjectRepository projects;
    private ProjectMemberRepository members;
    private UserRepository users;
    private ProjectService projectService;
    private AuditLogRepository auditLogs;
    private ProjectController controller;
    private MockHttpServletRequest request;

    @BeforeEach
    void setUp() {
        projects = mock(ProjectRepository.class);
        members = mock(ProjectMemberRepository.class);
        users = mock(UserRepository.class);
        projectService = mock(ProjectService.class);
        auditLogs = mock(AuditLogRepository.class);
        controller = new ProjectController(projects, members, users, projectService, auditLogs);
        request = new MockHttpServletRequest();
        request.setRemoteAddr("192.0.2.10");
        request.addHeader("User-Agent", "unit-test-agent");
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("actor-1", "n/a", List.of()));
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void createRequiresAccountAdminAndUniquifiesGeneratedSlug() {
        User nonAdmin = user("actor-1", Role.VIEWER);
        when(users.findById("actor-1")).thenReturn(Optional.of(nonAdmin));
        assertThrows(AccessDeniedException.class, () -> controller.create(
                new ProjectController.CreateProjectRequest("My Project", null, "desc"), request));

        when(users.findById("actor-1")).thenReturn(Optional.of(user("actor-1", Role.ADMIN)));
        when(projects.findAll()).thenReturn(List.of(project("p1", "my-project"), project("p2", "my-project-2")));
        Project created = project("p3", "my-project-3");
        when(projectService.create("actor-1", "My Project", "my-project-3", "desc", "192.0.2.10", "unit-test-agent"))
                .thenReturn(created);

        ProjectController.ProjectResponse response = controller.create(
                new ProjectController.CreateProjectRequest("My Project", "  ", "desc"), request);

        assertEquals("my-project-3", response.slug());
        assertEquals("ADMIN", response.role());
        verify(projectService).create("actor-1", "My Project", "my-project-3", "desc", "192.0.2.10", "unit-test-agent");
    }

    @Test
    void createUsesTrimmedExplicitSlugAndFallsBackForPunctuationOnlyName() {
        when(users.findById("actor-1")).thenReturn(Optional.of(user("actor-1", Role.ADMIN)));
        when(projects.findAll()).thenReturn(List.of());
        Project explicit = project("p1", "custom");
        when(projectService.create(any(), any(), any(), any(), any(), any())).thenReturn(explicit);
        assertEquals("custom", controller.create(
                new ProjectController.CreateProjectRequest("Name", " custom ", null), request).slug());
        assertEquals("custom", controller.create(
                new ProjectController.CreateProjectRequest("!!!", null, null), request).slug());
        verify(projectService).create("actor-1", "!!!", "project", null, "192.0.2.10", "unit-test-agent");
    }

    @Test
    void listOmitsDanglingMembershipsAndReturnsKnownProjects() {
        when(members.findByUserId("actor-1")).thenReturn(List.of(
                member("p1", "actor-1", Role.EDITOR), member("deleted", "actor-1", Role.VIEWER)));
        when(projects.findById("p1")).thenReturn(Optional.of(project("p1", "one")));
        when(projects.findById("deleted")).thenReturn(Optional.empty());

        List<ProjectController.ProjectResponse> response = controller.list(request);

        assertEquals(1, response.size());
        assertEquals("EDITOR", response.getFirst().role());
    }

    @Test
    void getAuditsMissingMembershipAndReturnsNotFoundForStaleProject() {
        when(members.findByProjectIdAndUserId("p1", "actor-1")).thenReturn(Optional.empty());
        assertThrows(AccessDeniedException.class, () -> controller.get("p1", request));
        verify(auditLogs).save(argThat((AuditLog log) -> log.getAction().equals("AUTHZ_ACCESS_DENIED")
                && log.getDetails().get("reason").equals("not_member")));

        when(members.findByProjectIdAndUserId("p1", "actor-1")).thenReturn(Optional.of(member("p1", "actor-1", Role.VIEWER)));
        when(projects.findById("p1")).thenReturn(Optional.empty());
        ResponseStatusException missing = assertThrows(ResponseStatusException.class, () -> controller.get("p1", request));
        assertEquals(HttpStatus.NOT_FOUND, missing.getStatusCode());
    }

    @Test
    void updateAndDeleteRequireProjectAdmin() {
        when(members.findByProjectIdAndUserId("p1", "actor-1")).thenReturn(Optional.of(member("p1", "actor-1", Role.EDITOR)));
        assertThrows(AccessDeniedException.class, () -> controller.update("p1",
                new ProjectController.UpdateProjectRequest("name", "desc"), request));
        assertThrows(AccessDeniedException.class, () -> controller.delete("p1", request));

        when(members.findByProjectIdAndUserId("p1", "actor-1")).thenReturn(Optional.of(member("p1", "actor-1", Role.ADMIN)));
        when(projectService.update("p1", "renamed", "new description", "actor-1", "192.0.2.10", "unit-test-agent"))
                .thenReturn(project("p1", "slug"));
        assertEquals("ADMIN", controller.update("p1",
                new ProjectController.UpdateProjectRequest("renamed", "new description"), request).role());
        controller.delete("p1", request);
        verify(projectService).delete("p1", "actor-1", "192.0.2.10", "unit-test-agent");
    }

    @Test
    void listMembersUsesUserEmailOrUserIdFallback() {
        when(members.findByProjectIdAndUserId("p1", "actor-1")).thenReturn(Optional.of(member("p1", "actor-1", Role.VIEWER)));
        when(members.findByProjectId("p1")).thenReturn(List.of(
                member("p1", "known", Role.EDITOR), member("p1", "deleted-user", Role.VIEWER)));
        when(users.findById("known")).thenReturn(Optional.of(user("known", "known@example.com", Role.ADMIN)));
        when(users.findById("deleted-user")).thenReturn(Optional.empty());

        List<ProjectController.MemberResponse> response = controller.listMembers("p1", request);

        assertEquals("known@example.com", response.get(0).email());
        assertEquals("deleted-user", response.get(1).email());
    }

    @Test
    void memberMutationsValidateRolesAndRecordAuditEvents() {
        when(members.findByProjectIdAndUserId("p1", "actor-1")).thenReturn(Optional.of(member("p1", "actor-1", Role.ADMIN)));
        User target = user("target", " Person@Example.com ", Role.ADMIN);
        when(users.findByNormalizedEmail("person@example.com")).thenReturn(Optional.of(target));
        when(members.findByProjectIdAndUserId("p1", "target")).thenReturn(Optional.empty());

        controller.addMember("p1", new ProjectController.AddMemberRequest(" Person@Example.com ", " editor "), request);
        verify(members).save(argThat((ProjectMember saved) -> saved.getProjectId().equals("p1")
                && saved.getUserId().equals("target") && saved.getRole() == Role.EDITOR));
        verify(auditLogs).save(argThat((AuditLog log) -> log.getAction().equals("PROJECT_MEMBER_ADDED")));

        ProjectMember existing = member("p1", "target", Role.VIEWER);
        when(members.findByProjectIdAndUserId("p1", "target")).thenReturn(Optional.of(existing));
        ResponseStatusException duplicate = assertThrows(ResponseStatusException.class,
                () -> controller.addMember("p1", new ProjectController.AddMemberRequest("person@example.com", "viewer"), request));
        assertEquals(HttpStatus.CONFLICT, duplicate.getStatusCode());
        ResponseStatusException badRole = assertThrows(ResponseStatusException.class,
                () -> controller.addMember("p1", new ProjectController.AddMemberRequest("person@example.com", "owner"), request));
        assertEquals(HttpStatus.BAD_REQUEST, badRole.getStatusCode());
    }

    @Test
    void updateRemoveMemberHandleMissingTargetsAndPersistAudit() {
        when(members.findByProjectIdAndUserId("p1", "actor-1")).thenReturn(Optional.of(member("p1", "actor-1", Role.ADMIN)));
        when(members.findByProjectIdAndUserId("p1", "missing")).thenReturn(Optional.empty());
        ResponseStatusException missing = assertThrows(ResponseStatusException.class,
                () -> controller.updateMemberRole("p1", "missing", new ProjectController.UpdateMemberRoleRequest("viewer"), request));
        assertEquals(HttpStatus.NOT_FOUND, missing.getStatusCode());
        assertThrows(ResponseStatusException.class,
                () -> controller.updateMemberRole("p1", "missing", new ProjectController.UpdateMemberRoleRequest("nope"), request));

        ProjectMember target = member("p1", "target", Role.VIEWER);
        when(members.findByProjectIdAndUserId("p1", "target")).thenReturn(Optional.of(target));
        controller.updateMemberRole("p1", "target", new ProjectController.UpdateMemberRoleRequest("editor"), request);
        assertEquals(Role.EDITOR, target.getRole());
        verify(auditLogs).save(argThat((AuditLog log) -> log.getAction().equals("PROJECT_MEMBER_ROLE_UPDATED")));
        controller.removeMember("p1", "target", request);
        verify(members).delete(target);
        verify(auditLogs).save(argThat((AuditLog log) -> log.getAction().equals("PROJECT_MEMBER_REMOVED")));
    }

    @Test
    void memberManagementRejectsNonAdminsAndMissingUsers() {
        when(members.findByProjectIdAndUserId("p1", "actor-1")).thenReturn(Optional.of(member("p1", "actor-1", Role.VIEWER)));
        assertThrows(AccessDeniedException.class, () -> controller.addMember("p1",
                new ProjectController.AddMemberRequest("x@example.com", "viewer"), request));
        assertThrows(AccessDeniedException.class, () -> controller.updateMemberRole("p1", "x",
                new ProjectController.UpdateMemberRoleRequest("viewer"), request));
        assertThrows(AccessDeniedException.class, () -> controller.removeMember("p1", "x", request));

        when(members.findByProjectIdAndUserId("p1", "actor-1")).thenReturn(Optional.of(member("p1", "actor-1", Role.ADMIN)));
        when(users.findByNormalizedEmail("missing@example.com")).thenReturn(Optional.empty());
        ResponseStatusException missingUser = assertThrows(ResponseStatusException.class,
                () -> controller.addMember("p1", new ProjectController.AddMemberRequest("missing@example.com", "viewer"), request));
        assertEquals(HttpStatus.NOT_FOUND, missingUser.getStatusCode());
        when(members.findByProjectIdAndUserId("p1", "unknown")).thenReturn(Optional.empty());
        assertThrows(ResponseStatusException.class, () -> controller.removeMember("p1", "unknown", request));
    }

    @Test
    void projectMustRetainAnAdminWhenRolesChangeOrMembersLeave() {
        ProjectMember actor = member("p1", "actor-1", Role.ADMIN);
        when(members.findByProjectIdAndUserId("p1", "actor-1")).thenReturn(Optional.of(actor));
        when(members.findByProjectId("p1")).thenReturn(List.of(actor));
        ResponseStatusException demote = assertThrows(ResponseStatusException.class,
                () -> controller.updateMemberRole("p1", "actor-1", new ProjectController.UpdateMemberRoleRequest("viewer"), request));
        assertEquals(HttpStatus.CONFLICT, demote.getStatusCode());
        ResponseStatusException remove = assertThrows(ResponseStatusException.class,
                () -> controller.removeMember("p1", "actor-1", request));
        assertEquals(HttpStatus.CONFLICT, remove.getStatusCode());
        verify(members, never()).delete(actor);
    }

    private static User user(String id, Role accountRole) {
        return user(id, id + "@example.com", accountRole);
    }

    private static User user(String id, String email, Role accountRole) {
        return new User(id, email, "hash", accountRole, UserStatus.ACTIVE, Instant.now());
    }

    private static Project project(String id, String slug) {
        return new Project(id, slug, slug, "description", Instant.now());
    }

    private static ProjectMember member(String projectId, String userId, Role role) {
        return new ProjectMember(projectId + "-" + userId, projectId, userId, role, Instant.now());
    }
}
