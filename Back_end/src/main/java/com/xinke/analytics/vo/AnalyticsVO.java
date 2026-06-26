package com.xinke.analytics.vo;

import java.math.BigDecimal;
import java.util.List;

public record AnalyticsVO(String courseId, int totalStudents, BigDecimal averageScore, BigDecimal participationRate, List<MasteryLevelVO> masteryLevels) {
}

