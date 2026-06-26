package com.xinke.usercenter.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;

@TableName("friendships")
public class Friendship {
    @TableId
    public String id;
    public String userId;
    public String friendId;
    public String status;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
}

