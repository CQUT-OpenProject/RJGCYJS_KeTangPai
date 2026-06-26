package com.xinke.analytics.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;

@TableName("knowledge_graph_edges")
public class KnowledgeGraphEdge {
    @TableId
    public String id;
    public String courseId;
    public String sourceNodeId;
    public String targetNodeId;
    public String relation;
    public LocalDateTime createdAt;
}

