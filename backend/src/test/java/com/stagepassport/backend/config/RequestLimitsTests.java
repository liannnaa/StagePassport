package com.stagepassport.backend.config;

import com.stagepassport.backend.security.RequestSizeLimitFilter;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class RequestLimitsTests {

    @Test
    void batchLimitAllowsMaxSize() {
        RequestLimits limits = new RequestLimits(1024, 2);

        limits.checkBatchSize("Test batch", List.of("one", "two"));
    }

    @Test
    void batchLimitRejectsOversizedBatch() {
        RequestLimits limits = new RequestLimits(1024, 2);

        assertThatThrownBy(() -> limits.checkBatchSize("Test batch", List.of("one", "two", "three")))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("at most 2 items");
    }

    @Test
    void requestSizeFilterRejectsOversizedContentLength() throws Exception {
        RequestSizeLimitFilter filter = new RequestSizeLimitFilter(new RequestLimits(8, 500));
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/performances");
        MockHttpServletResponse response = new MockHttpServletResponse();

        request.setContent("too many bytes".getBytes(StandardCharsets.UTF_8));

        filter.doFilter(request, response, new MockFilterChain());

        assertThat(response.getStatus()).isEqualTo(413);
    }
}
