package com.example.backend.prize;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.support.TransactionTemplate;

import com.example.backend.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

/** My prizes ({@code /api/prizes}) and redeeming at a stand ({@code /api/vouchers}), apart from the wheel. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:prize-test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class PrizeTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private PrizeService prizes;

    @Autowired
    private UserRepository users;

    @Autowired
    private TransactionTemplate transactions;

    private String register(String username) throws Exception {
        String body = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%1$s@example.com","username":"%1$s","password":"secret-pass","displayName":"%1$s"}
                                """.formatted(username)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.accessToken");
    }

    /** Makes them stand staff, then logs in again so the token carries ADMIN. */
    private String registerAdmin(String username) throws Exception {
        register(username);
        transactions.executeWithoutResult(status -> users.findByUsername(username).orElseThrow().setAdmin(true));
        String body = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s@example.com\",\"password\":\"secret-pass\"}".formatted(username)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.accessToken");
    }

    private WonPrize issue(String username) {
        return transactions.execute(status -> prizes.issueVoucher(PrizeSource.SHOP,
                users.findByUsername(username).orElseThrow(), "free-soft-drink", "Free soft drink",
                PrizeIcon.TICKET, "Fizz Corner, Food Court", 1));
    }

    private ResultActions as(String token, MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    @Test
    void listAndOpenMyPrizesButNotSomeoneElses() throws Exception {
        String ana = register("pr.ana");
        String bob = register("pr.bob");
        WonPrize prize = issue("pr.ana");

        as(ana, get("/api/prizes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].id").value(prize.getId().toString()))
                .andExpect(jsonPath("$.items[0].source").value("SHOP"))
                .andExpect(jsonPath("$.items[0].status").value("ACTIVE"));
        as(ana, get("/api/prizes/" + prize.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.voucherCode").value(prize.getVoucherCode()));

        as(bob, get("/api/prizes")).andExpect(jsonPath("$.totalItems").value(0));
        as(bob, get("/api/prizes/" + prize.getId())).andExpect(status().isNotFound());
    }

    @Test
    void standRedeemsOnceAndTheOwnerSeesItUsed() throws Exception {
        String ana = register("pr.cara");
        String staff = registerAdmin("pr.staff");
        WonPrize prize = issue("pr.cara");
        String redeem = "{\"code\":\"" + prize.getVoucherCode().toLowerCase() + "\"}";

        as(ana, post("/api/vouchers/redeem").contentType(MediaType.APPLICATION_JSON).content(redeem))
                .andExpect(status().isForbidden());
        as(staff, post("/api/vouchers/redeem").contentType(MediaType.APPLICATION_JSON).content(redeem))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("USED"));
        as(staff, post("/api/vouchers/redeem").contentType(MediaType.APPLICATION_JSON).content(redeem))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("voucher_used"));

        as(ana, get("/api/prizes/" + prize.getId())).andExpect(jsonPath("$.status").value("USED"));
    }
}
