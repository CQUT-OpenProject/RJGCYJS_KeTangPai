package com.xinke.usercenter.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("notifications")
@Data
public class Notification {
    @TableId
    public String id;
    public String userId;
    public String courseId;
    public String title;
    public String content;
    public String type;
    public Integer readFlag;
    public LocalDateTime createdAt;
}

