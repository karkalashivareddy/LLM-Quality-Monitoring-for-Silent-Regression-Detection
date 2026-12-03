package com.klef.llmq.backend.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.klef.llmq.backend.api.dto.ErrorDtos.ProblemResponse;
import com.klef.llmq.backend.observability.CorrelationIdFilter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import org.slf4j.MDC;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.filter.OncePerRequestFilter;

public class CookieOriginFilter extends OncePerRequestFilter {
    private final RequestOriginPolicy originPolicy;
    private final ObjectMapper objectMapper;

    public CookieOriginFilter(RequestOriginPolicy originPolicy, ObjectMapper objectMapper) {
        this.originPolicy = originPolicy;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        if ("POST".equals(request.getMethod())
                && ("/api/v1/auth/refresh".equals(path) || "/api/v1/auth/logout".equals(path))) {
            try {
                originPolicy.validate(request);
            } catch (AccessDeniedException denied) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
                objectMapper.writeValue(response.getOutputStream(),
                    new ProblemResponse("about:blank", "Forbidden", 403, "Request origin is not allowed",
                        path, Instant.now(), MDC.get(CorrelationIdFilter.MDC_KEY), Map.of()));
                return;
            }
        }
        chain.doFilter(request, response);
    }
}
