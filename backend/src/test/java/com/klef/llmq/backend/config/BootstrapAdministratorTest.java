package com.klef.llmq.backend.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.repository.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.ApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class BootstrapAdministratorTest {
    @Mock private UserRepository users;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private ApplicationArguments arguments;

    private BootstrapAdministrator bootstrap;

    @BeforeEach
    void setUp() {
        bootstrap = new BootstrapAdministrator(users, passwordEncoder, " Owner@Example.test ", "a-strong-synthetic-password");
    }

    @Test
    void createsOneNormalizedArgonEncodedAdministratorWhenExplicitlyRun() throws Exception {
        when(users.findByNormalizedEmail("owner@example.test")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("a-strong-synthetic-password")).thenReturn("$argon2id$encoded");

        bootstrap.run(arguments);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(users).save(captor.capture());
        User saved = captor.getValue();
        assertEquals("owner@example.test", saved.getEmail());
        assertEquals("owner@example.test", saved.getNormalizedEmail());
        assertEquals("$argon2id$encoded", saved.getPasswordHash());
        assertEquals(Role.ADMIN, saved.getRole());
        assertEquals(UserStatus.ACTIVE, saved.getStatus());
    }

    @Test
    void leavesExistingAccountAndPasswordUnchanged() throws Exception {
        when(users.findByNormalizedEmail("owner@example.test")).thenReturn(Optional.of(org.mockito.Mockito.mock(User.class)));

        bootstrap.run(arguments);

        verify(users, never()).save(any());
        verify(passwordEncoder, never()).encode(any());
    }

    @Test
    void rejectsWeakPasswordBeforeWritingAnAccount() {
        BootstrapAdministrator weak = new BootstrapAdministrator(users, passwordEncoder, "owner@example.test", "short");

        assertThrows(IllegalStateException.class, () -> weak.run(arguments));

        verify(users, never()).save(any());
        verify(passwordEncoder, never()).encode(any());
    }
}
