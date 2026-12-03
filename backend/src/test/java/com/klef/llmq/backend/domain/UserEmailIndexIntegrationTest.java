package com.klef.llmq.backend.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.klef.llmq.backend.repository.UserRepository;
import com.klef.llmq.backend.support.AbstractIntegrationTest;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class UserEmailIndexIntegrationTest extends AbstractIntegrationTest {
    @Autowired UserRepository users;

    @Test
    void normalizedEmailIndexPreventsCaseVariantDuplicates() {
        String base = "case-" + User.newId() + "@example.com";
        users.save(new User(User.newId(), base.toUpperCase(), "hash", Role.VIEWER, UserStatus.ACTIVE, Instant.now()));
        assertThat(users.findByNormalizedEmail(base).orElseThrow().getEmail()).isEqualTo(base);

        assertThatThrownBy(() -> users.save(new User(User.newId(), base, "hash", Role.VIEWER, UserStatus.ACTIVE, Instant.now())))
            .hasRootCauseInstanceOf(com.mongodb.MongoWriteException.class);
    }
}
