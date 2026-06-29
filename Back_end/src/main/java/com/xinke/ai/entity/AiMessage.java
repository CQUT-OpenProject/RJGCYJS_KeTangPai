package com.xinke.ai.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("ai_messages")
@Data
public class AiMessage {

    @TableId
    private String id;
    private String conversationId;
    private String role;
    private String content;
    private String pageDataJson;
    private String suggestionsJson;
    private Integer tokenCount;
    private LocalDateTime createdAt;
}
