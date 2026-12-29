package com.klef.llmq.backend.service;

import com.klef.llmq.backend.domain.PromptVersion;
import com.klef.llmq.backend.repository.PromptVersionRepository;
import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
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
        String id = PromptVersion.newId();
        PromptVersion prompt = new PromptVersion(id, projectId, name.trim(),
                template, description, 1, id, null, now);
        return prompts.save(prompt);
    }

    @Transactional
    public PromptVersion createVersion(String projectId, String basePromptId, String template, String description) {
        PromptVersion base = getByIdAndProjectId(basePromptId, projectId);
        String lineageId = base.getLineageId() == null ? base.getId() : base.getLineageId();
        if (base.getLineageId() == null) {
            base.assignLineageIdIfAbsent(lineageId);
            prompts.save(base);
        }
        PromptVersion latest = prompts.findTopByProjectIdAndLineageIdOrderByVersionDesc(projectId, lineageId);
        int nextVersion = latest == null ? base.getVersion() + 1 : latest.getVersion() + 1;
        Instant now = Instant.now();
        PromptVersion prompt = new PromptVersion(PromptVersion.newId(), projectId, base.getName(),
                template, description, nextVersion, lineageId, base.getId(), now);
        return prompts.save(prompt);
    }

    public Page<PromptVersion> findLineage(String projectId, String promptId, Pageable pageable) {
        PromptVersion base = getByIdAndProjectId(promptId, projectId);
        if (base.getLineageId() == null) {
            return new PageImpl<>(pageable.getPageNumber() == 0 ? java.util.List.of(base) : java.util.List.of(), pageable, 1);
        }
        return prompts.findByProjectIdAndLineageId(projectId, base.getLineageId(), pageable);
    }

    @Transactional
    public void delete(String projectId, String promptId) {
        PromptVersion existing = getByIdAndProjectId(promptId, projectId);
        prompts.delete(existing);
    }
}
