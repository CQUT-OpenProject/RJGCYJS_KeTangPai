package com.xinke.publicinfo.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("news")
@Data
public class News {
    @TableId
    public String id;
    public String title;
    public String content;
    public String imageUrl;
    public LocalDate publishDate;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
}

