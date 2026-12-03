package com.klef.llmq.backend.api;

import com.klef.llmq.backend.api.dto.AuthDtos.AuthResponse;
import com.klef.llmq.backend.api.dto.AuthDtos.LoginRequest;
import com.klef.llmq.backend.api.dto.AuthDtos.MessageResponse;
import com.klef.llmq.backend.security.RequestOriginPolicy;
import com.klef.llmq.backend.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Duration;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private static final String COOKIE = "llmq_refresh";
    private final AuthService authService;
    private final RequestOriginPolicy originPolicy;
    private final boolean cookieSecure;

    public AuthController(AuthService authService, RequestOriginPolicy originPolicy,
                          @Value("${app.security.cookie-secure}") boolean cookieSecure) {
        this.authService = authService;
        this.originPolicy = originPolicy;
        this.cookieSecure = cookieSecure;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        AuthService.AuthResult result = authService.login(request, ip(http), ua(http));
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie(result.refreshToken(), result.refreshExpiresAt()).toString()).body(result.response());
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(@CookieValue(name = COOKIE, required = false) String refreshToken, HttpServletRequest http) {
        originPolicy.validate(http);
        AuthService.AuthResult result = authService.refresh(refreshToken, ip(http), ua(http));
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, cookie(result.refreshToken(), result.refreshExpiresAt()).toString()).body(result.response());
    }

    @PostMapping("/logout")
    public ResponseEntity<MessageResponse> logout(@CookieValue(name = COOKIE, required = false) String refreshToken, HttpServletRequest http) {
        originPolicy.validate(http);
        authService.logout(refreshToken, ip(http), ua(http));
        ResponseCookie clear = ResponseCookie.from(COOKIE, "").httpOnly(true).secure(cookieSecure).sameSite("Strict").path("/api/v1/auth").maxAge(0).build();
        return ResponseEntity.ok().header(HttpHeaders.SET_COOKIE, clear.toString()).body(new MessageResponse("Logged out"));
    }

    private ResponseCookie cookie(String value, Instant expiresAt) {
        long maxAge = Math.max(0, Duration.between(Instant.now(), expiresAt).getSeconds());
        return ResponseCookie.from(COOKIE, value).httpOnly(true).secure(cookieSecure).sameSite("Strict").path("/api/v1/auth").maxAge(maxAge).build();
    }

    private static String ip(HttpServletRequest req) { return req.getRemoteAddr(); }
    private static String ua(HttpServletRequest req) {
        String ua = req.getHeader("User-Agent");
        return ua == null ? null : ua.substring(0, Math.min(512, ua.length()));
    }
}

