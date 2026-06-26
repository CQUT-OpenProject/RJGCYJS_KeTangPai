package com.xinke.course.dto;

import jakarta.validation.constraints.NotBlank;

public record AddChapterRequest(@NotBlank(message = "章节标题不能为空") String title) {
}

