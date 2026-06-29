package com.xinke.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class RegisterRequest {

    @NotBlank(message = "账号不能为空")
    private String account;
    @NotBlank(message = "密码不能为空")
    private String password;
    @NotBlank(message = "角色不能为空")
    @Pattern(regexp = "teacher|student", message = "角色只能是teacher或student")
    private String role;
    @NotBlank(message = "姓名不能为空")
    private String name;
    @NotBlank(message = "学校不能为空")
    private String school;
    private String code;
    @NotBlank(message = "图形验证码ID不能为空")
    private String captchaId;
    @NotBlank(message = "图形验证码不能为空")
    private String captchaCode;
}

