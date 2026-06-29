package com.xinke.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UpdateProfileRequest {

    @NotBlank(message = "姓名不能为空")
    private String name;
    private String school;
    private String avatar;
}
