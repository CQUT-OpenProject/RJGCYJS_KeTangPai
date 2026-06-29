package com.xinke.usercenter.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("messages")
@Data
public class UserMessage {
    @TableId
    public String id;
    public String senderId;
    public String receiverId;
    public String content;
    public Integer readFlag;
    public LocalDateTime createdAt;
}

