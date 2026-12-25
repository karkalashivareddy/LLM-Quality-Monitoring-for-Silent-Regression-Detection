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
        this.migrations = List.of(
            new Migration(1, this::migrateLegacyFieldsAndCreateIndexes),
            new Migration(2, this::createEvalCollectionsAndIndexes),
            new Migration(3, this::createEvidenceIndexes),
            new Migration(4, this::createRateLimitIndexes)
        );
    }

    @Override
    public void run(ApplicationArguments args) {
        mongo.indexOps(MIGRATION_COLLECTION).createIndex(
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
        mongo.indexOps("users").createIndex(
            new Index().on("normalizedEmail", Sort.Direction.ASC).unique().named("uk_users_normalized_email"));
        mongo.indexOps("projects").createIndex(
            new Index().on("slug", Sort.Direction.ASC).unique().named("uk_projects_slug"));
        mongo.indexOps("project_members").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).on("userId", Sort.Direction.ASC)
                .unique().named("uk_project_member"));
        mongo.indexOps("project_members").createIndex(
            new Index().on("userId", Sort.Direction.ASC).named("idx_project_members_user"));
        mongo.indexOps("refresh_tokens").createIndex(
            new Index().on("tokenHash", Sort.Direction.ASC).unique().named("uk_refresh_token_hash"));
        mongo.indexOps("refresh_tokens").createIndex(
            new Index().on("userId", Sort.Direction.ASC).named("idx_refresh_tokens_user"));
        mongo.indexOps("refresh_tokens").createIndex(
            new Index().on("familyId", Sort.Direction.ASC).named("idx_refresh_tokens_family"));
        mongo.indexOps("audit_log").createIndex(
            new Index().on("at", Sort.Direction.DESC).named("idx_audit_log_at"));
        mongo.indexOps("audit_log").createIndex(
            new Index().on("entity", Sort.Direction.ASC).on("entityId", Sort.Direction.ASC)
                .named("idx_audit_log_entity"));
        createEvalCollectionsAndIndexes();
    }

    private void createEvalCollectionsAndIndexes() {
        mongo.indexOps("datasets").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).named("idx_datasets_project"));
        mongo.indexOps("dataset_versions").createIndex(
            new Index().on("datasetId", Sort.Direction.ASC).on("version", Sort.Direction.ASC)
                .unique().named("uk_dataset_version"));
        mongo.indexOps("dataset_versions").createIndex(
            new Index().on("datasetId", Sort.Direction.ASC).named("idx_dataset_versions_dataset"));
        mongo.indexOps("dataset_items").createIndex(
            new Index().on("datasetVersionId", Sort.Direction.ASC).named("idx_dataset_items_version"));
        mongo.indexOps("prompt_versions").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).named("idx_prompt_versions_project"));
        mongo.indexOps("prompt_versions").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).on("name", Sort.Direction.ASC)
                .unique().named("uk_prompt_version_name"));
        mongo.indexOps("model_configs").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).named("idx_model_configs_project"));
        mongo.indexOps("model_configs").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).on("name", Sort.Direction.ASC)
                .unique().named("uk_model_config_name"));
        mongo.indexOps("eval_runs").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).named("idx_eval_runs_project"));
        mongo.indexOps("eval_runs").createIndex(
            new Index().on("datasetVersionId", Sort.Direction.ASC).named("idx_eval_runs_dataset"));
        mongo.indexOps("eval_runs").createIndex(
            new Index().on("promptVersionId", Sort.Direction.ASC).named("idx_eval_runs_prompt"));
        mongo.indexOps("eval_runs").createIndex(
            new Index().on("modelConfigId", Sort.Direction.ASC).named("idx_eval_runs_model"));
        mongo.indexOps("run_items").createIndex(
            new Index().on("runId", Sort.Direction.ASC).named("idx_run_items_run"));
        mongo.indexOps("run_items").createIndex(
            new Index().on("datasetItemId", Sort.Direction.ASC).named("idx_run_items_dataset_item"));
        mongo.indexOps("scores").createIndex(
            new Index().on("runItemId", Sort.Direction.ASC).named("idx_scores_run_item"));
        mongo.indexOps("comparison_reports").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).named("idx_comparison_reports_project"));
        mongo.indexOps("gate_policies").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).named("idx_gate_policies_project"));
        mongo.indexOps("gate_policies").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).on("name", Sort.Direction.ASC)
                .unique().named("uk_gate_policy_name"));
        mongo.indexOps("alerts").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).named("idx_alerts_project"));
        mongo.indexOps("alerts").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).on("acknowledged", Sort.Direction.ASC)
                .named("idx_alerts_project_ack"));
        mongo.indexOps("trend_points").createIndex(
            new Index().on("projectId", Sort.Direction.ASC).on("metricName", Sort.Direction.ASC)
                .named("idx_trend_points_project_metric"));
    }

    private void createEvidenceIndexes() {
        mongo.indexOps("run_snapshots").createIndex(
            new Index().on("runId", Sort.Direction.ASC).unique().named("uk_run_snapshot_run"));
        mongo.indexOps("trend_points").createIndex(
            new Index().on("runId", Sort.Direction.ASC).on("metricName", Sort.Direction.ASC)
                .unique().named("uk_trend_point_run_metric"));
        mongo.indexOps("alerts").createIndex(
            new Index().on("comparisonReportId", Sort.Direction.ASC)
                .on("gatePolicyId", Sort.Direction.ASC).on("type", Sort.Direction.ASC)
                .unique().named("uk_alert_comparison_gate_type"));
    }

    private void createRateLimitIndexes() {
        mongo.indexOps("rate_limit_windows").createIndex(
            new Index().on("expiresAt", Sort.Direction.ASC).expire(0).named("ttl_rate_limit_windows"));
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
