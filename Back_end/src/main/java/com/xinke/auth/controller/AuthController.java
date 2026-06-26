package com.xinke.auth.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import com.xinke.auth.dto.LoginRequest;
import com.xinke.auth.dto.RegisterRequest;
import com.xinke.auth.dto.ResetPasswordRequest;
import com.xinke.auth.dto.SendSmsRequest;
import com.xinke.auth.service.AuthService;
import com.xinke.auth.vo.LoginVO;
import com.xinke.auth.vo.SmsSendVO;
import com.xinke.auth.vo.SuccessVO;
import com.xinke.auth.vo.UserVO;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public LoginVO login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/register")
    public SuccessVO register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/sms/send")
    public SmsSendVO sendSms(@Valid @RequestBody SendSmsRequest request) {
        return authService.sendSms(request);
    }

    @PostMapping("/logout")
    @SaCheckLogin
    public SuccessVO logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return authService.logout(authorization);
    }

    @GetMapping("/profile")
    @SaCheckLogin
    public UserVO getProfile(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return authService.getProfile(authorization);
    }

    @PostMapping("/password/reset")
    public SuccessVO resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return authService.resetPassword(request);
    }
}

