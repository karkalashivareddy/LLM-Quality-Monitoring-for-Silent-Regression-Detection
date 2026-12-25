package com.klef.llmq.backend.config;

import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.repository.UserRepository;
import java.time.Instant;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Creates one initial administrator only when explicitly enabled by an operator. */
@Component
@ConditionalOnProperty(prefix = "app.security.bootstrap-admin", name = "enabled", havingValue = "true")
public class BootstrapAdministrator implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(BootstrapAdministrator.class);

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;

    public BootstrapAdministrator(
            UserRepository users,
            PasswordEncoder passwordEncoder,
            @Value("${app.security.bootstrap-admin.email}") String email,
            @Value("${app.security.bootstrap-admin.password}") String password) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        String normalizedEmail = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
        if (!normalizedEmail.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalStateException("Bootstrap administrator email is invalid");
        }
        if (password == null || password.length() < 16) {
            throw new IllegalStateException("Bootstrap administrator password must be at least 16 characters");
        }
        if (users.findByNormalizedEmail(normalizedEmail).isPresent()) {
            log.info("Bootstrap administrator already exists; existing credentials were left unchanged");
            return;
        }

        Instant now = Instant.now();
        User administrator = new User(User.newId(), normalizedEmail, passwordEncoder.encode(password), Role.ADMIN, UserStatus.ACTIVE, now);
        try {
            users.save(administrator);
            log.info("Bootstrap administrator created");
        } catch (DuplicateKeyException duplicate) {
            if (users.findByNormalizedEmail(normalizedEmail).isEmpty()) throw duplicate;
            log.info("Bootstrap administrator was created by another application instance");
        }
    }
}
