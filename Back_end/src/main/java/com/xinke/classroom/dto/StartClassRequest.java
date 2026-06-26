package com.xinke.classroom.dto;

import jakarta.validation.constraints.NotBlank;

public record StartClassRequest(@NotBlank(message = "课程ID不能为空") String courseId) {
}

