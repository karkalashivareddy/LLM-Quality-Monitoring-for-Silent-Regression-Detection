package com.klef.llmq.backend.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.klef.llmq.backend.api.dto.ErrorDtos.ProblemResponse;
import com.klef.llmq.backend.observability.CorrelationIdFilter;
import com.klef.llmq.backend.security.JwtAuthFilter;
import com.klef.llmq.backend.security.CookieOriginFilter;
import com.klef.llmq.backend.security.RequestOriginPolicy;
import com.klef.llmq.backend.security.RateLimitFilter;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.slf4j.MDC;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.CorsFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthFilter jwtAuthFilter,
                                            CookieOriginFilter cookieOriginFilter, RateLimitFilter rateLimitFilter, ObjectMapper om) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(Customizer.withDefaults())
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint((req, res, e) -> writeProblem(res, om, 401, "Unauthorized", "Authentication required", req.getRequestURI()))
                .accessDeniedHandler((req, res, e) -> writeProblem(res, om, 403, "Forbidden", "Access denied", req.getRequestURI())))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/v1/auth/login", "/api/v1/auth/refresh", "/api/v1/auth/logout").permitAll()
                .requestMatchers("/actuator/health/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html", "/error").permitAll()
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/api/**").authenticated()
                .anyRequest().denyAll())
            .headers(headers -> {
                headers.contentTypeOptions(Customizer.withDefaults());
                headers.frameOptions(frame -> frame.deny());
                headers.referrerPolicy(r -> r.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER));
                headers.permissionsPolicy(p -> p.policy("camera=(), microphone=(), geolocation=()"));
                headers.httpStrictTransportSecurity(hsts -> hsts.includeSubDomains(true).preload(true));
                headers.contentSecurityPolicy(csp -> csp.policyDirectives(
                    "default-src 'self'; " +
                    "script-src 'self' 'unsafe-inline'; " +
                    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
                    "font-src 'self' https://fonts.gstatic.com; " +
                    "img-src 'self' data:; " +
                    "connect-src 'self'; " +
                    "frame-ancestors 'none'; " +
                    "base-uri 'self'; " +
                    "form-action 'self'"
                ));
            });
        http.addFilterBefore(rateLimitFilter, UsernamePasswordAuthenticationFilter.class);
        http.addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
        http.addFilterBefore(cookieOriginFilter, CorsFilter.class);
        return http.build();
    }

    @Bean
    RateLimitFilter rateLimitFilter(
            @Value("${app.security.rate-limit.login-max:5}") int loginMax,
            @Value("${app.security.rate-limit.auth-max:20}") int authMax,
            @Value("${app.security.rate-limit.execute-max:10}") int executeMax,
            @Value("${app.security.rate-limit.compare-max:30}") int compareMax,
            @Value("${app.security.rate-limit.default-max:100}") int defaultMax,
            @Value("${app.security.rate-limit.window-ms:60000}") long windowMs,
            @Value("${app.security.rate-limit.hmac-secret:${JWT_SECRET:}}") String hmacSecret,
            com.klef.llmq.backend.security.RateLimitCounter counter) {
        return new RateLimitFilter(loginMax, authMax, executeMax, compareMax, defaultMax, windowMs, hmacSecret, counter);
    }

    @Bean
    FilterRegistrationBean<RateLimitFilter> rateLimitFilterRegistration(RateLimitFilter filter) {
        FilterRegistrationBean<RateLimitFilter> registration = new FilterRegistrationBean<>(filter);
        registration.addUrlPatterns("/api/*");
        registration.setOrder(1);
        return registration;
    }

    @Bean
    CookieOriginFilter cookieOriginFilter(RequestOriginPolicy originPolicy, ObjectMapper objectMapper) {
        return new CookieOriginFilter(originPolicy, objectMapper);
    }

    private void writeProblem(HttpServletResponse res, ObjectMapper om, int status, String title, String detail, String instance) throws java.io.IOException {
        res.setStatus(status);
        res.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        ProblemResponse body = new ProblemResponse("about:blank", title, status, detail, instance, Instant.now(), MDC.get(CorrelationIdFilter.MDC_KEY), Map.of());
        om.writeValue(res.getOutputStream(), body);
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(RequestOriginPolicy originPolicy) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.copyOf(originPolicy.allowedOrigins()));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Correlation-Id", "Idempotency-Key"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
