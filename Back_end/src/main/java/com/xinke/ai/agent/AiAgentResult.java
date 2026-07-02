package com.xinke.ai.agent;

import java.util.List;
import org.springframework.util.StringUtils;
/**调用 _courses   course_detail  course_activities*/
public record AiAgentResult(List<AiToolResult> toolResults) {

    public boolean hasSuccessfulTools() {
        return toolResults.stream().anyMatch(AiToolResult::success);
    }

    public String summary() {
        return toolResults.stream()
                .filter(AiToolResult::success)
                .map(AiToolResult::summary)
                .filter(StringUtils::hasText)
                .reduce((left, right) -> left + "\n" + right)
                .orElse("");
    }/** 作为prompt的总结 */    

    public String toolNames() {
        return toolResults.stream()
                .filter(AiToolResult::success)
                .map(AiToolResult::name)
                .filter(StringUtils::hasText)
                .reduce((left, right) -> left + "、" + right)
                .orElse("");
    }/** 调用工具名称 */
}/** 调用工具结果 */
