package com.klef.llmq.backend.security;

import java.time.Instant;

/** Shared counter boundary; implementations must atomically increment a fixed window. */
public interface RateLimitCounter {
    long increment(String key, Instant windowStart, Instant expiresAt);
}
