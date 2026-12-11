package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.ProjectMember;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface ProjectMemberRepository extends MongoRepository<ProjectMember, String> {
    Optional<ProjectMember> findByProjectIdAndUserId(String projectId, String userId);
    java.util.List<ProjectMember> findByUserId(String userId);
    java.util.List<ProjectMember> findByProjectId(String projectId);
}
