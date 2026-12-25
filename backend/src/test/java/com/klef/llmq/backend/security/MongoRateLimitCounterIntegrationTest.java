package com.klef.llmq.backend.security;

import static org.assertj.core.api.Assertions.assertThat;
import com.klef.llmq.backend.support.AbstractIntegrationTest;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class MongoRateLimitCounterIntegrationTest extends AbstractIntegrationTest {
    @Autowired MongoRateLimitCounter firstNode;
    @Autowired MongoRateLimitCounter secondNode;

    @Test void independentApplicationNodesShareAtomicWindowCounts() {
        String key = "integration-" + java.util.UUID.randomUUID();
        Instant start = Instant.now();
        Instant expiry = start.plusSeconds(120);
        assertThat(firstNode.increment(key, start, expiry)).isEqualTo(1);
        assertThat(secondNode.increment(key, start, expiry)).isEqualTo(2);
        assertThat(firstNode.increment(key, start, expiry)).isEqualTo(3);
    }
}
