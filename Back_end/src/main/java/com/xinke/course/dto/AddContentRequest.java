package com.xinke.course.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AddContentRequest(
        String chapterId,
        @NotBlank(message = "活动标题不能为空") String title,
        @NotBlank(message = "活动类型不能为空")
        @Pattern(regexp = "courseware|homework|material|interaction|topic", message = "活动类型不正确") String type,
        String content,
        LocalDateTime deadline,
        String assignmentType,
        BigDecimal totalScore,
        String status
) {
}

