package com.xinke.course.dto;

import jakarta.validation.constraints.NotBlank;

public record JoinCourseRequest(@NotBlank(message = "加课码不能为空") String joinCode) {
}

