package com.example.backend.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.jayway.jsonpath.JsonPath;

/** Upload, serve, replace and remove a profile photo. */
@SpringBootTest
@AutoConfigureMockMvc
class AvatarTests {

    /** The 8-byte PNG signature plus filler: enough for type detection. */
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n', 0, 0, 0, 13};
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16};

    @Autowired
    private MockMvc mockMvc;

    private String accessToken(String name) throws Exception {
        String body = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%1$s@example.com","username":"%1$s","password":"secret-pass","displayName":"%1$s"}
                                """.formatted(name)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.accessToken");
    }

    private ResultActions upload(String token, String filename, byte[] content) throws Exception {
        return mockMvc.perform(multipart(HttpMethod.PUT, "/api/users/me/avatar")
                .file(new MockMultipartFile("file", filename, "application/octet-stream", content))
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    private String avatarUrl(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.avatarUrl");
    }

    @Test
    void uploadedPhotoIsServedPubliclyAndCachedForAYear() throws Exception {
        String token = accessToken("pia");

        String url = avatarUrl(upload(token, "me.png", PNG).andExpect(status().isOk()));
        assertThat(url).startsWith("/api/files/avatars/").endsWith(".png");

        mockMvc.perform(get(url)) // no token
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "image/png"))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "max-age=31536000, public, immutable"));
    }

    @Test
    void replacingThePhotoDeletesTheOldFile() throws Exception {
        String token = accessToken("quinn");
        String first = avatarUrl(upload(token, "a.png", PNG).andExpect(status().isOk()));
        String second = avatarUrl(upload(token, "b.jpg", JPEG).andExpect(status().isOk()));

        assertThat(second).isNotEqualTo(first).endsWith(".jpg");
        mockMvc.perform(get(first)).andExpect(status().isNotFound());
        mockMvc.perform(get(second)).andExpect(status().isOk());
    }

    @Test
    void removingThePhotoClearsItAndDeletesTheFile() throws Exception {
        String token = accessToken("rosa");
        String url = avatarUrl(upload(token, "a.png", PNG).andExpect(status().isOk()));

        mockMvc.perform(delete("/api/users/me/avatar").header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").doesNotExist());
        mockMvc.perform(get(url)).andExpect(status().isNotFound());
    }

    @Test
    void nonImagesAreRejectedWhateverTheirName() throws Exception {
        String token = accessToken("sam");

        upload(token, "evil.png", "<script>alert(1)</script>".getBytes())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("bad_request"));
    }

    @Test
    void uploadNeedsALogin() throws Exception {
        mockMvc.perform(multipart(HttpMethod.PUT, "/api/users/me/avatar")
                        .file(new MockMultipartFile("file", "a.png", "image/png", PNG)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void unknownOrInvalidFileKeysAreNotFound() throws Exception {
        mockMvc.perform(get("/api/files/avatars/does-not-exist.png")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/files/avatars/..passwd")).andExpect(status().isNotFound());
    }
}
