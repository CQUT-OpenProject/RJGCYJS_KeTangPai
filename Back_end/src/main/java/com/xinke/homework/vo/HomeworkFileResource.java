package com.xinke.homework.vo;

import org.springframework.core.io.Resource;

public record HomeworkFileResource(
        Resource resource,
        String fileName,
        String contentType,
        long contentLength
) {
}
