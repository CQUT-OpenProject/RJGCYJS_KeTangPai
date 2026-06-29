package com.xinke.course.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("topic_comments")
@Data
public class TopicComment {

    @TableId
    private String id;
    private String courseId;
    private String topicId;
    private String userId;
    private String userName;
    private String content;
    private Integer realName;
    private Integer deleted;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
