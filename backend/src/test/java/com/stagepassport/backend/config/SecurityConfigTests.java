package com.stagepassport.backend.config;

import com.stagepassport.backend.controller.HealthController;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = HealthController.class)
@Import({SecurityConfig.class, RequestLimitsConfig.class})
@TestPropertySource(properties = {
        "stagepassport.limits.max-request-bytes=8",
        "stagepassport.limits.max-batch-size=500"
})
class SecurityConfigTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void healthEndpointIsPublic() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk());
    }

    @Test
    void apiEndpointsRequireAuthenticationAndDoNotCreateSessions() throws Exception {
        mockMvc.perform(get("/api/performances"))
                .andExpect(status().isForbidden())
                .andExpect(header().string("Set-Cookie", not("JSESSIONID")));
    }

    @Test
    void oversizedApiRequestsAreRejectedBeforeAuthentication() throws Exception {
        mockMvc.perform(post("/api/performances")
                        .contentType("application/json")
                        .content("0123456789"))
                .andExpect(status().isContentTooLarge());
    }
}
