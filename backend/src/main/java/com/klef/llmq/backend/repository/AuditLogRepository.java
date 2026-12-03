package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.AuditLog;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface AuditLogRepository extends MongoRepository<AuditLog, String> {
}
