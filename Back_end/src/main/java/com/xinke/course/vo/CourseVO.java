package com.xinke.course.vo;

import com.xinke.course.entity.Course;

public record CourseVO(
        String id,
        String name,
        String classInfo,
        String joinCode,
        String instructor,
        String instructorId,
        String semester,
        String type,
        String memberRole,
        String status,
        long members,
        boolean isPinned
) {
    public static CourseVO of(Course course, long members, boolean pinned) {
        return of(course, members, pinned, null);
    }

    public static CourseVO of(Course course, long members, boolean pinned, String memberRole) {
        return new CourseVO(
                course.getId(),
                course.getName(),
                course.getClassInfo(),
                course.getJoinCode(),
                course.getInstructorName(),
                course.getInstructorId(),
                course.getSemester(),
                course.getType(),
                memberRole,
                course.getStatus(),
                members,
                pinned
        );
    }
}

