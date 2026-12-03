package com.klef.llmq.backend.security;


import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class AuthPrincipal {
    private AuthPrincipal() {}

    public static String userId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof String id)) {
            throw new IllegalStateException("Unauthenticated");
        }
        return id;
    }
}

