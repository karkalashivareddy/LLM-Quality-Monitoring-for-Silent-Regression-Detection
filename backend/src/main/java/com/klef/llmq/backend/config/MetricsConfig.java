package com.klef.llmq.backend.config;

import com.klef.llmq.backend.metrics.MetricRegistry;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MetricsConfig {
    @Bean
    public MetricRegistry metricRegistry() {
        MetricRegistry registry = new MetricRegistry();
        registry.registerDefaults();
        return registry;
    }
}
