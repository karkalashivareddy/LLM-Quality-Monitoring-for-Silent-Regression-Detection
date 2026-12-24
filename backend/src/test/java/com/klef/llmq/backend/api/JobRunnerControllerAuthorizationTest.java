package com.klef.llmq.backend.api;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.klef.llmq.backend.domain.ProjectMember;
import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.executor.JobRunner;
import com.klef.llmq.backend.repository.ProjectMemberRepository;
import com.klef.llmq.backend.service.DatasetService;
import com.klef.llmq.backend.service.EvalRunService;
import com.klef.llmq.backend.service.RunSnapshotService;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

class JobRunnerControllerAuthorizationTest {
    private JobRunner jobRunner;
    private EvalRunService runService;
    private ProjectMemberRepository members;
    private JobRunnerController controller;

    @BeforeEach
    void setUp() {
        jobRunner = mock(JobRunner.class);
        runService = mock(EvalRunService.class);
        members = mock(ProjectMemberRepository.class);
        controller = new JobRunnerController(jobRunner, members, runService, mock(DatasetService.class),
                mock(RunSnapshotService.class));
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("user-a", "n/a"));
        ProjectMember editor = mock(ProjectMember.class);
        when(editor.getRole()).thenReturn(Role.EDITOR);
        when(members.findByProjectIdAndUserId("project-a", "user-a")).thenReturn(Optional.of(editor));
    }

    @AfterEach
    void clearContext() { SecurityContextHolder.clearContext(); }

    @Test
    void rejectsForeignRunBeforeSettingCancellationFlag() {
        when(runService.getByIdAndProjectId("run-b", "project-a"))
                .thenThrow(new SecurityException("Access denied to eval run"));

        assertThrows(SecurityException.class,
                () -> controller.cancel("project-a", "run-b", new MockHttpServletRequest()));

        verify(jobRunner, never()).cancelRun("run-b", "project-a");
        verify(runService, never()).markCancelled("run-b", "project-a");
    }
}
