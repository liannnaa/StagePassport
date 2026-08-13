package com.stagepassport.backend.config;

import java.util.Collection;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public record RequestLimits(long maxRequestBytes, int maxBatchSize) {

    public void checkBatchSize(String operation, Collection<?> items) {
        int size = items == null ? 0 : items.size();

        if (size > maxBatchSize) {
            throw new ResponseStatusException(
                    HttpStatus.CONTENT_TOO_LARGE,
                    operation + " supports at most " + maxBatchSize + " items."
            );
        }
    }
}
