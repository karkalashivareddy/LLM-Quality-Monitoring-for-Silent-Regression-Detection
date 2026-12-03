package com.klef.llmq.backend.security;

import java.util.UUID;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class AuthPrincipal {
    private AuthPrincipal() {}

    public static UUID userId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UUID uuid)) {
            throw new IllegalStateException("Unauthenticated");
        }
        return uuid;
    }
}
