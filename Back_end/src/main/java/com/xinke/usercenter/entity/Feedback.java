package com.xinke.usercenter.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("feedback")
@Data
public class Feedback {
    @TableId
    public String id;
    public String userId;
    public String content;
    public String status;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
}

