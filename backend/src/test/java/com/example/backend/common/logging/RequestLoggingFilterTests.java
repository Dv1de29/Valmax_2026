package com.example.backend.common.logging;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = "app.request-logging.enabled=true")
@AutoConfigureMockMvc
@ExtendWith(OutputCaptureExtension.class)
class RequestLoggingFilterTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void logsOneLinePerRequestIncludingOnesRejectedBySecurity(CapturedOutput output) throws Exception {
        mockMvc.perform(get("/api/health").queryParam("token", "secret")).andExpect(status().isOk());
        mockMvc.perform(get("/api/users/me")).andExpect(status().isUnauthorized());

        assertThat(output.getOut())
                .containsPattern("\\[REQUEST/ GET\\]: /api/health Status: 200 \\(\\d+ ms\\)")
                .containsPattern("\\[REQUEST/ GET\\]: /api/users/me Status: 401 \\(\\d+ ms\\)")
                .doesNotContain("secret"); // query strings are never logged
    }
}
