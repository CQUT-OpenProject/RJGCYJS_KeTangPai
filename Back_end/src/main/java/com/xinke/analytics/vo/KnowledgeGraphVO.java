package com.xinke.analytics.vo;

import java.util.List;

public record KnowledgeGraphVO(String courseId, List<KnowledgeNodeVO> nodes, List<KnowledgeEdgeVO> edges) {
}

