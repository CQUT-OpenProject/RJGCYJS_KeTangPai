package com.xinke.homework.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import lombok.Data;

@Data
@TableName("grades")
public class HomeworkGrade {
    @TableId
    public String id;
    public String courseId;
    public String studentId;
    public String studentName;
    public String type;
    public String sourceId;
    public BigDecimal score;
    public BigDecimal total;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
}
