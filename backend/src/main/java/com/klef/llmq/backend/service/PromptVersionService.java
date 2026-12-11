package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.PromptVersion;
import com.klef.llmq.backend.repository.PromptVersionRepository;
import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PromptVersionService {
    private final PromptVersionRepository prompts;

    public PromptVersionService(PromptVersionRepository prompts) {
        this.prompts = prompts;
    }

    public Page<PromptVersion> findByProjectId(String projectId, Pageable pageable) {
        return prompts.findByProjectId(projectId, pageable);
    }

    public PromptVersion getByIdAndProjectId(String id, String projectId) {
        PromptVersion prompt = prompts.findById(id).orElseThrow(() -> new IllegalArgumentException("Prompt not found"));
        if (!prompt.getProjectId().equals(projectId)) {
            throw new SecurityException("Access denied to prompt");
        }
        return prompt;
    }

    @Transactional
    public PromptVersion create(String projectId, String name, String template, String description) {
        Instant now = Instant.now();
        long count = prompts.countByProjectId(projectId);
        PromptVersion prompt = new PromptVersion(PromptVersion.newId(), projectId, name.trim(),
                template, description, (int) count + 1, now);
        return prompts.save(prompt);
    }

    @Transactional
    public PromptVersion createVersion(String projectId, String name, String template, String description, int baseVersion) {
        Instant now = Instant.now();
        long count = prompts.countByProjectId(projectId);
        PromptVersion prompt = new PromptVersion(PromptVersion.newId(), projectId, name.trim(),
                template, description, (int) count + 1, now);
        return prompts.save(prompt);
    }

    @Transactional
    public void delete(String projectId, String promptId) {
        PromptVersion existing = getByIdAndProjectId(promptId, projectId);
        prompts.delete(existing);
    }
}
