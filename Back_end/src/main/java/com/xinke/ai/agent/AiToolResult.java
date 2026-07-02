package com.xinke.ai.agent;

public record AiToolResult(
        String name,
        boolean success,
        String summary
) {
}/** 显示调用结果 */
