package com.example.backend.benibiru;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.benibiru.dto.BeNibiruRewardResponse;
import com.example.backend.benibiru.dto.ClaimBeNibiruRewardRequest;
import com.example.backend.common.security.CurrentUser;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/benibiru")
public class BeNibiruController {

    private final BeNibiruService beNibiruService;

    public BeNibiruController(BeNibiruService beNibiruService) {
        this.beNibiruService = beNibiruService;
    }

    @PostMapping("/rewards")
    @ResponseStatus(HttpStatus.CREATED)
    public BeNibiruRewardResponse claimReward(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ClaimBeNibiruRewardRequest request) {
        return beNibiruService.claimReward(CurrentUser.id(jwt), request);
    }
}
