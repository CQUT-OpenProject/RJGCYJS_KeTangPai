package com.xinke.course.vo;

import com.xinke.course.entity.CourseActivity;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ActivityVO(
        String id,
        String courseId,
        String chapterId,
        String title,
        String type,
        String content,
        LocalDateTime deadline,
        String status,
        String assignmentType,
        BigDecimal totalScore,
        Integer order,
        LocalDateTime createdAt,
        Integer gradedCount,
        Integer ungradedCount,
        Integer unsubmittedCount
) {
    public static ActivityVO from(CourseActivity activity) {
        return new ActivityVO(
                activity.getId(),
                activity.getCourseId(),
                activity.getChapterId(),
                activity.getTitle(),
                activity.getType(),
                activity.getContent(),
                activity.getDeadline(),
                activity.getStatus(),
                activity.getAssignmentType(),
                activity.getTotalScore(),
                activity.getDisplayOrder(),
                activity.getCreatedAt(),
                null,
                null,
                null
        );
    }

    public static ActivityVO fromWithStats(CourseActivity activity, Integer gradedCount, Integer ungradedCount, Integer unsubmittedCount) {
        return new ActivityVO(
                activity.getId(),
                activity.getCourseId(),
                activity.getChapterId(),
                activity.getTitle(),
                activity.getType(),
                activity.getContent(),
                activity.getDeadline(),
                activity.getStatus(),
                activity.getAssignmentType(),
                activity.getTotalScore(),
                activity.getDisplayOrder(),
                activity.getCreatedAt(),
                gradedCount,
                ungradedCount,
                unsubmittedCount
        );
    }
}
