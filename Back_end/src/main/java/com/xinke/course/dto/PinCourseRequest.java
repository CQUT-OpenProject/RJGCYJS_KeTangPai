package com.xinke.course.dto;

import jakarta.validation.constraints.NotNull;

public record PinCourseRequest(@NotNull(message = "置顶状态不能为空") Boolean pinned) {
}

