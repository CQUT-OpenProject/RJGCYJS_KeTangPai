package com.xinke.usercenter.dto;

import jakarta.validation.constraints.NotBlank;

public record FeedbackRequest(@NotBlank(message = "反馈内容不能为空") String content) {
}

