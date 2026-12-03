package com.klef.llmq.backend.config;

import com.mongodb.client.MongoCollection;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import org.bson.Document;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.data.annotation.Id;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.stereotype.Component;

@Component
public class MongoMigrationRunner implements ApplicationRunner {
    private static final String MIGRATION_COLLECTION = "schema_migrations";
    private static final Logger log = LoggerFactory.getLogger(MongoMigrationRunner.class);
    private final MongoTemplate mongo;
    private final List<Migration> migrations;

    public MongoMigrationRunner(MongoTemplate mongo) {
        this.mongo = mongo;
        this.migrations = List.of(new Migration(1, this::migrateLegacyFieldsAndCreateIndexes));
    }

    @Override
    public void run(ApplicationArguments args) {
        mongo.indexOps(MIGRATION_COLLECTION).ensureIndex(
            new Index().on("version", Sort.Direction.ASC).unique().named("uk_schema_migrations_version"));
        for (Migration migration : migrations.stream().sorted().toList()) {
            String id = "V" + migration.version();
            if (mongo.findById(id, AppliedMigration.class, MIGRATION_COLLECTION) != null) {
                continue;
            }
            migration.action().run();
            mongo.insert(new AppliedMigration(id, migration.version(), Instant.now()), MIGRATION_COLLECTION);
            log.info("Applied Mongo migration {}", id);
        }
    }

    private void migrateLegacyFieldsAndCreateIndexes() {
        MongoCollection<Document> users = mongo.getCollection("users");
        for (Document user : users.find(new Document("normalizedEmail", null))) {
            Object email = user.get("email");
            if (!(email instanceof String value) || value.isBlank()) {
                throw new IllegalStateException("Cannot normalize email for user document " + user.get("_id"));
            }
            users.updateOne(new Document("_id", user.get("_id")),
                new Document("$set", new Document("normalizedEmail", value.trim().toLowerCase(Locale.ROOT))));
        }
        users.updateMany(new Document("role", "USER"), new Document("$set", new Document("role", "VIEWER")));
        mongo.getCollection("project_members").updateMany(
            new Document("role", "USER"), new Document("$set", new Document("role", "VIEWER")));
        mongo.indexOps("users").ensureIndex(
            new Index().on("normalizedEmail", Sort.Direction.ASC).unique().named("uk_users_normalized_email"));
        mongo.indexOps("projects").ensureIndex(
            new Index().on("slug", Sort.Direction.ASC).unique().named("uk_projects_slug"));
        mongo.indexOps("project_members").ensureIndex(
            new Index().on("projectId", Sort.Direction.ASC).on("userId", Sort.Direction.ASC)
                .unique().named("uk_project_member"));
        mongo.indexOps("project_members").ensureIndex(
            new Index().on("userId", Sort.Direction.ASC).named("idx_project_members_user"));
        mongo.indexOps("refresh_tokens").ensureIndex(
            new Index().on("tokenHash", Sort.Direction.ASC).unique().named("uk_refresh_token_hash"));
        mongo.indexOps("refresh_tokens").ensureIndex(
            new Index().on("userId", Sort.Direction.ASC).named("idx_refresh_tokens_user"));
        mongo.indexOps("refresh_tokens").ensureIndex(
            new Index().on("familyId", Sort.Direction.ASC).named("idx_refresh_tokens_family"));
        mongo.indexOps("audit_log").ensureIndex(
            new Index().on("at", Sort.Direction.DESC).named("idx_audit_log_at"));
        mongo.indexOps("audit_log").ensureIndex(
            new Index().on("entity", Sort.Direction.ASC).on("entityId", Sort.Direction.ASC)
                .named("idx_audit_log_entity"));
    }

    private record Migration(int version, Runnable action) implements Comparable<Migration> {
        @Override
        public int compareTo(Migration other) {
            return Integer.compare(version, other.version);
        }
    }

    @org.springframework.data.mongodb.core.mapping.Document(MIGRATION_COLLECTION)
    private record AppliedMigration(@Id String id, int version, Instant appliedAt) {}
}
