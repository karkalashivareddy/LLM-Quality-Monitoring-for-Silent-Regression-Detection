package com.klef.llmq.backend.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.klef.llmq.backend.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@AutoConfigureMockMvc
class SecurityHeadersIntegrationTest extends AbstractIntegrationTest {

    @Autowired MockMvc mvc;

    @Test
    void publicEndpointHasSecurityHeaders() throws Exception {
        mvc.perform(get("/actuator/health").secure(true))
            .andExpect(status().isOk())
            .andExpect(header().string("X-Content-Type-Options", "nosniff"))
            .andExpect(header().string("X-Frame-Options", "DENY"))
            .andExpect(header().string("Referrer-Policy", "no-referrer"))
            .andExpect(header().exists("Content-Security-Policy"))
            .andExpect(header().exists("Permissions-Policy"))
            .andExpect(header().string("Strict-Transport-Security",
                org.hamcrest.Matchers.containsString("max-age=")));
    }

    @Test
    void trailingSlashHealthPathDoesNotExposeOtherActuatorEndpoints() throws Exception {
        var slashHealth = mvc.perform(get("/actuator/health/").secure(true)).andReturn().getResponse().getStatus();
        org.junit.jupiter.api.Assertions.assertTrue(slashHealth == 200 || slashHealth == 404,
            "health trailing slash may resolve health or be absent, but must not expose a protected endpoint");
        mvc.perform(get("/actuator/env/").secure(true))
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().is4xxClientError());
    }
}
