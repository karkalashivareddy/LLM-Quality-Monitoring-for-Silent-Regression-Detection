package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.User;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface UserRepository extends MongoRepository<User, String> {
    Optional<User> findByNormalizedEmail(String normalizedEmail);
}
