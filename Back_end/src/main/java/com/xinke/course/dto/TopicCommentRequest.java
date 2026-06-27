package com.xinke.course.dto;

import jakarta.validation.constraints.NotBlank;

public record TopicCommentRequest(
        @NotBlank(message = "评论内容不能为空") String content,
        Boolean realName
) {
}
