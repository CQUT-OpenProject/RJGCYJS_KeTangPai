package com.xinke.analytics.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import lombok.Data;

@Data
@TableName("analytics_snapshots")
public class AnalyticsSnapshot {
    @TableId
    public String id;
    public String courseId;
    public Integer totalStudents;
    public BigDecimal averageScore;
    public BigDecimal participationRate;
    public String masteryJson;
    public LocalDateTime createdAt;
}

