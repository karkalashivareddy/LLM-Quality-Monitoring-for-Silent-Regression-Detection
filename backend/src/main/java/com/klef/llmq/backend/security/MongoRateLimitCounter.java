package com.klef.llmq.backend.security;

import java.time.Instant;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Repository;

/** Mongo-backed atomic counters. Mongo unavailability intentionally fails the request closed. */
@Repository
public class MongoRateLimitCounter implements RateLimitCounter {
    private final MongoTemplate mongo;

    public MongoRateLimitCounter(MongoTemplate mongo) { this.mongo = mongo; }

    @Override
    public long increment(String key, Instant windowStart, Instant expiresAt) {
        Query query = Query.query(Criteria.where("_id").is(key));
        Update update = new Update().inc("count", 1).setOnInsert("windowStart", windowStart)
            .setOnInsert("expiresAt", expiresAt);
        try {
            RateLimitWindow result = mongo.findAndModify(query, update,
                FindAndModifyOptions.options().upsert(true).returnNew(true), RateLimitWindow.class,
                "rate_limit_windows");
            if (result == null) throw new IllegalStateException("Rate limit counter did not return a value");
            return result.count();
        } catch (DuplicateKeyException concurrentInsert) {
            RateLimitWindow result = mongo.findAndModify(query, new Update().inc("count", 1),
                FindAndModifyOptions.options().returnNew(true), RateLimitWindow.class, "rate_limit_windows");
            if (result == null) throw concurrentInsert;
            return result.count();
        }
    }

    @org.springframework.data.mongodb.core.mapping.Document("rate_limit_windows")
    private record RateLimitWindow(@org.springframework.data.annotation.Id String id, long count,
                                   Instant windowStart, Instant expiresAt) {}
}
