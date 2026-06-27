package com.xinke.analytics.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@TableName("grades")
public class Grade {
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

    public String getId() {
        return id;
    }

    public String getCourseId() {
        return courseId;
    }

    public String getStudentId() {
        return studentId;
    }

    public String getStudentName() {
        return studentName;
    }

    public String getType() {
        return type;
    }

    public String getSourceId() {
        return sourceId;
    }

    public BigDecimal getScore() {
        return score;
    }

    public BigDecimal getTotal() {
        return total;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}

