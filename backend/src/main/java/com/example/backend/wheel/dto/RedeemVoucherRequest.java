package com.example.backend.wheel.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** {@code POST /api/vouchers/redeem}: the code read from the customer's QR. */
public record RedeemVoucherRequest(
        @NotBlank(message = "Scan or type a voucher code.") @Size(max = 20, message = "That isn't a voucher code.") String code) {
}
