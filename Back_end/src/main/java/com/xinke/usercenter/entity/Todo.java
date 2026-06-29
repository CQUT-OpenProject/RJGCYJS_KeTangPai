package com.xinke.usercenter.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("todos")
@Data
public class Todo {
    @TableId
    public String id;
    public String userId;
    public String title;
    public String type;
    public LocalDateTime deadline;
    public String status;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
}

