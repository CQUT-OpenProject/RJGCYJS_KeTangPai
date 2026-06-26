package com.xinke.usercenter.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;

@TableName("messages")
public class UserMessage {
    @TableId
    public String id;
    public String senderId;
    public String receiverId;
    public String content;
    public Integer readFlag;
    public LocalDateTime createdAt;
}

