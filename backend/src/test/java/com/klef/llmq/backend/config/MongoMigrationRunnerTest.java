package com.klef.llmq.backend.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.klef.llmq.backend.support.AbstractIntegrationTest;
import java.util.UUID;
import org.bson.Document;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.data.mongodb.core.MongoTemplate;

@AutoConfigureMockMvc
class MongoMigrationRunnerTest extends AbstractIntegrationTest {
    @Autowired MongoMigrationRunner migrations;
    @Autowired MongoTemplate mongo;

    @Test
    void migratesLegacyUserFieldsAndRecordsV1Once() {
        String userId = UUID.randomUUID().toString();
        String memberId = UUID.randomUUID().toString();
        String email = "Legacy-" + userId + "@example.com";
        mongo.getCollection("schema_migrations").deleteOne(new Document("_id", "V1"));
        mongo.getCollection("users").insertOne(new Document("_id", userId)
            .append("email", email).append("role", "USER"));
        mongo.getCollection("project_members").insertOne(new Document("_id", memberId)
            .append("projectId", UUID.randomUUID().toString()).append("userId", userId).append("role", "USER"));

        migrations.run(null);
        migrations.run(null);

        assertThat(mongo.getCollection("schema_migrations").countDocuments(new Document("_id", "V1"))).isEqualTo(1);
        assertThat(mongo.findById("V1", Document.class, "schema_migrations")).containsEntry("version", 1);
        assertThat(mongo.getCollection("users").find(new Document("_id", userId)).first())
            .containsEntry("normalizedEmail", email.toLowerCase(java.util.Locale.ROOT))
            .containsEntry("role", "VIEWER");
        assertThat(mongo.getCollection("project_members").find(new Document("_id", memberId)).first())
            .containsEntry("role", "VIEWER");
        assertThat(mongo.indexOps("users").getIndexInfo())
            .anySatisfy(index -> assertThat(index.getName()).isEqualTo("uk_users_normalized_email"));
    }
}
