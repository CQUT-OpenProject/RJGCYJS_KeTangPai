package com.xinke.course.dto;

public record UpdateCourseRequest(
        String name,
        String classInfo,
        String semester,
        String type,
        String status,
        String description,
        String schedule
) {
}

