package com.klef.llmq.backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.klef.llmq.backend.domain.PromptVersion;
import com.klef.llmq.backend.repository.PromptVersionRepository;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class PromptVersionLineageTest {
    private final PromptVersionRepository repository = mock(PromptVersionRepository.class);
    private final PromptVersionService service = new PromptVersionService(repository);

    @Test void childKeepsExplicitParentAndLineageWithoutRewritingHistory() {
        PromptVersion base = new PromptVersion("base", "project", "Support", "Hello {{input}}", "first", 1, "base", null, Instant.EPOCH);
        when(repository.findById("base")).thenReturn(Optional.of(base));
        when(repository.save(any(PromptVersion.class))).thenAnswer(call -> call.getArgument(0));
        PromptVersion child = service.createVersion("project", "base", "Answer {{input}}", "second");
        assertEquals("base", child.getLineageId());
        assertEquals("base", child.getParentVersionId());
        assertEquals(2, child.getVersion());
        assertEquals("Support", child.getName());
        assertEquals("Hello {{input}}", base.getTemplate());
    }

    @Test void foreignBaseCannotBeUsedToCreateAProjectVersion() {
        when(repository.findById("foreign")).thenReturn(Optional.of(new PromptVersion("foreign", "another", "Support", "template", "", 1, Instant.EPOCH)));
        assertThrows(SecurityException.class, () -> service.createVersion("project", "foreign", "new template", ""));
        verify(repository, never()).save(any(PromptVersion.class));
    }

    @Test void creatingChildOfLegacyRecordAddsOnlyExplicitLineageMetadata() {
        PromptVersion legacy = new PromptVersion("legacy", "project", "Support", "original", "", 7, Instant.EPOCH);
        org.springframework.test.util.ReflectionTestUtils.setField(legacy, "lineageId", null);
        when(repository.findById("legacy")).thenReturn(Optional.of(legacy));
        when(repository.save(any(PromptVersion.class))).thenAnswer(call -> call.getArgument(0));
        PromptVersion child = service.createVersion("project", "legacy", "revised", "");
        assertEquals("legacy", legacy.getLineageId());
        assertEquals("original", legacy.getTemplate());
        assertEquals(8, child.getVersion());
        assertEquals("legacy", child.getParentVersionId());
    }
}
