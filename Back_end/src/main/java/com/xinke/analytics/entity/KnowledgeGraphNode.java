package com.xinke.analytics.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@TableName("knowledge_graph_nodes")
public class KnowledgeGraphNode {
    @TableId
    public String id;
    public String courseId;
    public String label;
    public BigDecimal mastery;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
}

