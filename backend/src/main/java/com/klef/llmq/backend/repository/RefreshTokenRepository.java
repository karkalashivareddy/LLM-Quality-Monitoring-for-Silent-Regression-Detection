package com.klef.llmq.backend.repository;

import com.klef.llmq.backend.domain.RefreshToken;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface RefreshTokenRepository extends MongoRepository<RefreshToken, String> {
    Optional<RefreshToken> findByTokenHash(String tokenHash);
    List<RefreshToken> findByFamilyId(String familyId);
    void deleteByUserId(String userId);
    long deleteByExpiresAtBefore(Instant cutoff);
}
