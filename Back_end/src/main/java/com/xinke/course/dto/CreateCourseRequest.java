package com.xinke.course.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record CreateCourseRequest(
        @NotBlank(message = "课程名称不能为空") String name,
        String classInfo,
        @NotBlank(message = "学期不能为空") String semester,
        @NotBlank(message = "课程类型不能为空")
        @Pattern(regexp = "mixed|student|teacher", message = "课程类型不正确") String type,
        String description
) {
}

