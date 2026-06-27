package com.xinke.course.vo;

import org.springframework.core.io.Resource;

public record CourseMaterialFileResource(
        Resource resource,
        String fileName,
        String contentType,
        long contentLength
) {
}
