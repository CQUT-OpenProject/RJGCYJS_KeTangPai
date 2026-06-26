package com.xinke.analytics.vo;

import com.xinke.analytics.entity.Grade;
import java.math.BigDecimal;

public record GradeVO(String id, String courseId, String studentName, String type, BigDecimal score, BigDecimal total) {
    public static GradeVO from(Grade grade) {
        return new GradeVO(grade.id, grade.courseId, grade.studentName, grade.type, grade.score, grade.total);
    }
}

