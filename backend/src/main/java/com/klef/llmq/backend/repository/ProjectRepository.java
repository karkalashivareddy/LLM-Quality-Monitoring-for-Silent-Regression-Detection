package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.Project;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ProjectRepository extends MongoRepository<Project, String> {
}
