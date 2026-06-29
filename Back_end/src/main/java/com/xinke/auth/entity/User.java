package com.xinke.auth.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("users")
@Data
public class User {

    @TableId
    private String id;
    private String account;
    private String passwordHash;
    private String name;
    private String role;
    private String avatar;
    private String school;
    private String phone;
    private String email;
    private String status;
    private Integer deleted;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
