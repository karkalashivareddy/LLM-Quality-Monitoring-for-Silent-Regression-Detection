package com.klef.llmq.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class LlmqBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(LlmqBackendApplication.class, args);
    }
}
