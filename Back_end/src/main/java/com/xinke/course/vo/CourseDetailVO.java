package com.xinke.course.vo;

import com.xinke.course.entity.Course;

/**
 * 课程细节，主要包括当前课程的相关信息
 */
public record CourseDetailVO(
        String id,
        String name,
        String classInfo,
        String joinCode,
        String instructor,
        String instructorId,
        String semester,
        String type,
        String status,
        long members,
        boolean isPinned,
        String description,
        String schedule
) {
    public static CourseDetailVO of(Course course, long members, boolean pinned) {
        return new CourseDetailVO(
                course.getId(),
                course.getName(),
                course.getClassInfo(),
                course.getJoinCode(),
                course.getInstructorName(),
                course.getInstructorId(),
                course.getSemester(),
                course.getType(),
                course.getStatus(),
                members,
                pinned,
                course.getDescription(),
                course.getSchedule()
        );
    }
}

