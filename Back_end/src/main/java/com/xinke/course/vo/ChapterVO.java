package com.xinke.course.vo;

import com.xinke.course.entity.CourseChapter;
import java.time.LocalDateTime;

public record ChapterVO(
        String id,
        String courseId,
        String title,
        Integer order,
        LocalDateTime createdAt
) {
    public static ChapterVO from(CourseChapter chapter) {
        return new ChapterVO(
                chapter.getId(),
                chapter.getCourseId(),
                chapter.getTitle(),
                chapter.getDisplayOrder(),
                chapter.getCreatedAt()
        );
    }
}
