package com.xinke.classroom.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record AttendanceRequest(
        @NotBlank(message = "考勤方式不能为空")
        @Pattern(regexp = "qrcode|code|gps", message = "考勤方式不正确") String method
) {
}

