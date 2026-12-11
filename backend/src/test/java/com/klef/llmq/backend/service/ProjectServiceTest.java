package com.klef.llmq.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.AuditLog;
import com.klef.llmq.backend.domain.Project;
import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.repository.AuditLogRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.repository.ProjectRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class ProjectServiceTest {
    private ProjectRepository projects;
    private ProjectMemberRepository members;
    private AuditLogRepository auditLogs;
    private ProjectService service;

    @BeforeEach
    void setUp() {
        projects = mock(ProjectRepository.class);
        members = mock(ProjectMemberRepository.class);
        auditLogs = mock(AuditLogRepository.class);
        service = new ProjectService(projects, members, auditLogs);
    }

    @Test
    void createPersistsProjectAdminMembershipAndAudit() {
        when(projects.save(any(Project.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Project created = service.create("user-1", " My Project ", " my-project ", "desc", "192.0.2.1", "agent");

        assertThat(created.getName()).isEqualTo("My Project");
        assertThat(created.getSlug()).isEqualTo("my-project");
        verify(members).save(argThat(member -> member.getProjectId().equals(created.getId())
                && member.getUserId().equals("user-1") && member.getRole() == Role.ADMIN));
        verify(auditLogs).save(argThat(log -> log.getAction().equals("PROJECT_CREATED")
                && log.getIp().equals("192.0.2.1") && log.getUserAgent().equals("agent")));
    }

    @Test
    void updateChangesProjectAndWritesAudit() {
        Project project = new Project("p1", "before", "slug", "old", Instant.EPOCH);
        when(projects.findById("p1")).thenReturn(Optional.of(project));
        when(projects.save(project)).thenReturn(project);

        Project updated = service.update("p1", " after ", "new", "actor", "198.51.100.2", "browser");

        assertThat(updated.getName()).isEqualTo("after");
        assertThat(updated.getDescription()).isEqualTo("new");
        verify(auditLogs).save(argThat(log -> log.getAction().equals("PROJECT_UPDATED")
                && log.getActorId().equals("actor") && log.getDetails().get("name").equals("after")));
        assertThatThrownBy(() -> service.update("missing", "x", null, "actor", null, null))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void deleteRemovesEveryMembershipThenProjectAndAudits() {
        Project project = new Project("p1", "name", "slug", null, Instant.EPOCH);
        ProjectMember first = new ProjectMember("m1", "p1", "u1", Role.ADMIN, Instant.EPOCH);
        ProjectMember second = new ProjectMember("m2", "p1", "u2", Role.VIEWER, Instant.EPOCH);
        when(projects.findById("p1")).thenReturn(Optional.of(project));
        when(members.findByProjectId("p1")).thenReturn(List.of(first, second));

        service.delete("p1", "actor", "203.0.113.1", "agent");

        verify(members).delete(first);
        verify(members).delete(second);
        verify(projects).delete(project);
        ArgumentCaptor<AuditLog> log = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogs).save(log.capture());
        assertThat(log.getValue().getAction()).isEqualTo("PROJECT_DELETED");
        assertThat(log.getValue().getDetails()).containsEntry("slug", "slug");
        assertThatThrownBy(() -> service.delete("missing", "actor", null, null))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
