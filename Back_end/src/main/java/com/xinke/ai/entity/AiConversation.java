package com.xinke.ai.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("ai_conversations")
@Data
public class AiConversation {

    @TableId
    private String id;
    private String userId;
    private String pageType;
    private String title;
    private String contextJson;
    private String status;
    private Integer deleted;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
