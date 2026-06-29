package com.xinke.publicinfo.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("products")
@Data
public class Product {
    @TableId
    public String id;
    public String name;
    public String descriptionJson;
    public String tagsJson;
    public Integer displayOrder;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
}

