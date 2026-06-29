package com.xinke.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LoginRequest {

    @NotBlank(message = "登录方式不能为空")
    private String loginType;
    private String account;
    private String password;
    private String phone;
    private String code;
    private String captchaId;
    private String captchaCode;
}

