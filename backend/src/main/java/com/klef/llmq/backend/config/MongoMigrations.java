package com.klef.llmq.backend.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.stereotype.Component;

@Component
public class MongoMigrations implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(MongoMigrations.class);
    private final MongoTemplate mongo;

    public MongoMigrations(MongoTemplate mongo) {
        this.mongo = mongo;
    }

    @Override
    public void run(ApplicationArguments args) {
        mongo.indexOps("users").ensureIndex(new Index().on("email", Sort.Direction.ASC).unique().named("uk_users_email"));
        mongo.indexOps("projects").ensureIndex(new Index().on("slug", Sort.Direction.ASC).unique().named("uk_projects_slug"));
        mongo.indexOps("project_members").ensureIndex(new Index().on("projectId", Sort.Direction.ASC).on("userId", Sort.Direction.ASC).unique().named("uk_project_member"));
        mongo.indexOps("project_members").ensureIndex(new Index().on("userId", Sort.Direction.ASC).named("idx_project_members_user"));
        mongo.indexOps("refresh_tokens").ensureIndex(new Index().on("tokenHash", Sort.Direction.ASC).unique().named("uk_refresh_token_hash"));
        mongo.indexOps("refresh_tokens").ensureIndex(new Index().on("userId", Sort.Direction.ASC).named("idx_refresh_tokens_user"));
        mongo.indexOps("refresh_tokens").ensureIndex(new Index().on("familyId", Sort.Direction.ASC).named("idx_refresh_tokens_family"));
        mongo.indexOps("audit_log").ensureIndex(new Index().on("at", Sort.Direction.DESC).named("idx_audit_log_at"));
        mongo.indexOps("audit_log").ensureIndex(new Index().on("entity", Sort.Direction.ASC).on("entityId", Sort.Direction.ASC).named("idx_audit_log_entity"));
        log.info("Mongo indexes ensured");
    }
}

