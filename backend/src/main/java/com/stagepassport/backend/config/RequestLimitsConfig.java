package com.stagepassport.backend.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RequestLimitsConfig {

    @Bean
    public RequestLimits requestLimits(
            @Value("${stagepassport.limits.max-request-bytes}") long maxRequestBytes,
            @Value("${stagepassport.limits.max-batch-size}") int maxBatchSize
    ) {
        return new RequestLimits(maxRequestBytes, maxBatchSize);
    }
}
