package com.xinke.course.vo;

import com.xinke.course.entity.CourseActivity;
import java.time.LocalDateTime;

public record ActivityVO(
        String id,
        String courseId,
        String chapterId,
        String title,
        String type,
        String content,
        Integer order,
        LocalDateTime createdAt
) {
    public static ActivityVO from(CourseActivity activity) {
        return new ActivityVO(
                activity.getId(),
                activity.getCourseId(),
                activity.getChapterId(),
                activity.getTitle(),
                activity.getType(),
                activity.getContent(),
                activity.getDisplayOrder(),
                activity.getCreatedAt()
        );
    }
}

