package com.klef.llmq.backend.api;

import com.klef.llmq.backend.api.dto.AuthDtos.UserResponse;
import com.klef.llmq.backend.repository.UserRepository;
import com.klef.llmq.backend.security.AuthPrincipal;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class MeController {
    private final UserRepository users;

    public MeController(UserRepository users) {
        this.users = users;
    }

    @GetMapping("/me")
    public UserResponse me() {
        var user = users.findById(AuthPrincipal.userId()).orElseThrow();
        return new UserResponse(user.getId(), user.getEmail(), user.getRole().name());
    }
}

