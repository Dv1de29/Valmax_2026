package com.example.backend.task;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import com.example.backend.common.dev.DevDataSeeder;
import com.jayway.jsonpath.JsonPath;

/** With the dev seed on (local dev), any signed-in user can list every QR task's code. */
@SpringBootTest(properties = {
    "app.dev-seed.enabled=true",
    "spring.datasource.url=jdbc:h2:mem:dev-qr-codes-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1"
})
@AutoConfigureMockMvc
class DevQrCodeTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void anyUserGetsEveryQrTaskWithItsCode() throws Exception {
        // A plain festival-goer from the seed, not in any organization.
        String body = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"sam.okafor@example.com\",\"password\":\"" + DevDataSeeder.DEV_PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String token = JsonPath.read(body, "$.accessToken");

        mockMvc.perform(get("/api/dev/tasks/qr/codes").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.title == 'Find the hidden Valmax sign')].organizationName")
                        .value(Matchers.contains("Valmax Festival")))
                .andExpect(jsonPath("$[?(@.title == 'Find the hidden Valmax sign')].location.pinId")
                        .value(Matchers.contains("B")))
                .andExpect(jsonPath("$[*].link").value(Matchers.everyItem(Matchers.startsWith("valmax://tasks/qr/"))));
    }
}
