package com.xinke.ai.agent;

public record AiToolResult(
        String name,
        boolean success,
        String summary
) {
}
