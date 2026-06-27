package com.xinke.course.vo;

import com.xinke.course.entity.TopicComment;
import java.time.LocalDateTime;

public record TopicCommentVO(
        String id,
        String userId,
        String userName,
        String content,
        boolean realName,
        LocalDateTime createdAt
) {
    public static TopicCommentVO from(TopicComment comment) {
        boolean showRealName = comment.getRealName() == null || comment.getRealName() == 1;
        return new TopicCommentVO(
                comment.getId(),
                comment.getUserId(),
                showRealName ? comment.getUserName() : "匿名用户",
                comment.getContent(),
                showRealName,
                comment.getCreatedAt()
        );
    }
}
