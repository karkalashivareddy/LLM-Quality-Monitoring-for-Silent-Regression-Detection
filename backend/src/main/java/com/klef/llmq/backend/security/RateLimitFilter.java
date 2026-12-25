package com.klef.llmq.backend.security;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;
import com.klef.llmq.backend.api.dto.ErrorDtos.ProblemResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.MDC;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

/** Distributed fixed-window limits backed by the shared Mongo counter. */
public class RateLimitFilter extends OncePerRequestFilter {
    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private final ObjectMapper objectMapper;
    private final RateLimitCounter counter;
    private final SecretKeySpec hmacKey;
    private final int loginMax, authMax, executeMax, compareMax, defaultMax;
    private final long windowMs;

    public RateLimitFilter(int loginMax, int authMax, int executeMax, int compareMax, int defaultMax,
                           long windowMs, String hmacSecret, RateLimitCounter counter) {
        this(loginMax, authMax, executeMax, compareMax, defaultMax, windowMs, hmacSecret, counter,
            JsonMapper.builder().findAndAddModules().build());
    }

    RateLimitFilter(int loginMax, int authMax, int executeMax, int compareMax, int defaultMax,
                    long windowMs, String hmacSecret, RateLimitCounter counter, ObjectMapper objectMapper) {
        if (loginMax < 1 || authMax < 1 || executeMax < 1 || compareMax < 1 || defaultMax < 1 || windowMs < 1
                || hmacSecret == null || hmacSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException("Rate limits, window, and 32-byte HMAC secret must be configured");
        }
        this.loginMax = loginMax; this.authMax = authMax; this.executeMax = executeMax;
        this.compareMax = compareMax; this.defaultMax = defaultMax; this.windowMs = windowMs;
        this.counter = java.util.Objects.requireNonNull(counter);
        this.objectMapper = objectMapper;
        this.hmacKey = new SecretKeySpec(hmacSecret.getBytes(StandardCharsets.UTF_8), HMAC_ALGORITHM);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        int limit = limitFor(path);
        long nowMs = System.currentTimeMillis();
        long startMs = Math.floorDiv(nowMs, windowMs) * windowMs;
        Instant start = Instant.ofEpochMilli(startMs);
        Instant expires = Instant.ofEpochMilli(startMs + windowMs * 2);
        String identity = request.getRemoteAddr() + ':' + request.getMethod() + ':' + routeGroup(path) + ':' + startMs;
        long count = counter.increment(hmac(identity), start, expires);
        response.setHeader("X-RateLimit-Limit", String.valueOf(limit));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(Math.max(0, limit - count)));
        response.setHeader("X-RateLimit-Reset", String.valueOf((startMs + windowMs) / 1000));
        if (count > limit) {
            response.setStatus(429); response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
            objectMapper.writeValue(response.getOutputStream(), new ProblemResponse("about:blank", "Too Many Requests", 429,
                "Rate limit exceeded. Try again later.", path, Instant.now(), MDC.get("correlationId"), Map.of()));
            return;
        }
        chain.doFilter(request, response);
    }

    private int limitFor(String path) {
        if (path.equals("/api/v1/auth/login")) return loginMax;
        if (path.startsWith("/api/v1/auth/")) return authMax;
        if (path.startsWith("/api/v1/projects/") && path.contains("/runs/") && path.endsWith("/execute")) return executeMax;
        if (path.startsWith("/api/v1/projects/") && path.contains("/comparisons")) return compareMax;
        return defaultMax;
    }

    private String routeGroup(String path) {
        if (path.equals("/api/v1/auth/login")) return "auth-login";
        if (path.startsWith("/api/v1/auth/")) return "auth";
        if (path.startsWith("/api/v1/projects/") && path.contains("/runs/") && path.endsWith("/execute")) return "run-execute";
        if (path.startsWith("/api/v1/projects/") && path.contains("/comparisons")) return "comparison";
        if (path.startsWith("/api/v1/projects/")) return "project-api";
        return "api-other";
    }

    private String hmac(String value) {
        try { Mac mac = Mac.getInstance(HMAC_ALGORITHM); mac.init(hmacKey);
            return java.util.HexFormat.of().formatHex(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.GeneralSecurityException e) { throw new IllegalStateException("Rate limit HMAC unavailable", e); }
    }
}
