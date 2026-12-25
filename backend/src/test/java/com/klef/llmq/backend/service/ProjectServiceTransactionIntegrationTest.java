package com.klef.llmq.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;

import com.klef.llmq.backend.domain.AuditLog;
import com.klef.llmq.backend.repository.AuditLogRepository;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.repository.ProjectRepository;
import com.klef.llmq.backend.support.AbstractIntegrationTest;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

@AutoConfigureMockMvc
class ProjectServiceTransactionIntegrationTest extends AbstractIntegrationTest {
    @Autowired ProjectService projectService;
    @Autowired ProjectRepository projects;
    @Autowired ProjectMemberRepository members;
    @MockitoSpyBean AuditLogRepository auditLogs;

    @Test
    void auditFailureRollsBackProjectAndMembership() {
        long projectsBefore = projects.count();
        long membersBefore = members.count();
        long auditBefore = auditLogs.count();
        doThrow(new IllegalStateException("simulated audit failure")).when(auditLogs).save(any(AuditLog.class));

        assertThatThrownBy(() -> projectService.create("transaction-test-user", "Rollback", "rollback-test",
                "transaction test", "127.0.0.1", "test"))
            .isInstanceOf(IllegalStateException.class);

        assertThat(projects.count()).isEqualTo(projectsBefore);
        assertThat(members.count()).isEqualTo(membersBefore);
        assertThat(auditLogs.count()).isEqualTo(auditBefore);
    }
}
