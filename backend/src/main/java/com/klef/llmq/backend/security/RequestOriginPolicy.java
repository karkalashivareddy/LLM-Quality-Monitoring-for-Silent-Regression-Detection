package com.klef.llmq.backend.security;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class RequestOriginPolicy {
    private final Set<String> allowedOrigins;

    public RequestOriginPolicy(@Value("${app.security.cors-allowed-origins}") String origins) {
        this.allowedOrigins = Arrays.stream(origins.split(","))
            .map(String::trim)
            .filter(origin -> !origin.isEmpty())
            .collect(Collectors.toUnmodifiableSet());
        if (allowedOrigins.isEmpty()) {
            throw new IllegalArgumentException("At least one CORS origin must be configured");
        }
    }

    public Set<String> allowedOrigins() {
        return allowedOrigins;
    }

    public void validate(HttpServletRequest request) {
        String origin = request.getHeader("Origin");
        if (origin != null) {
            if (allowedOrigins.contains(origin.trim())) return;
            throw denied();
        }

        String referer = request.getHeader("Referer");
        if (referer != null) {
            try {
                URI uri = URI.create(referer);
                if (uri.isAbsolute() && uri.getRawAuthority() != null
                        && allowedOrigins.contains(uri.getScheme() + "://" + uri.getRawAuthority())) {
                    return;
                }
            } catch (IllegalArgumentException ignored) {
                throw denied();
            }
        }
        throw denied();
    }

    private static AccessDeniedException denied() {
        return new AccessDeniedException("Request origin is not allowed");
    }
}
