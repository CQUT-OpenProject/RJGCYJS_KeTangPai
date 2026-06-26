package com.xinke.ai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.Map;

public record AiChatRequest(
        @NotBlank(message = "页面类型不能为空") String pageType,
        @NotNull(message = "页面上下文不能为空") Map<String, Object> pageData,
        @NotBlank(message = "消息不能为空") String message,
        List<AiHistoryMessage> history
) {
}

