package com.xinke.course.dto;

import jakarta.validation.constraints.NotBlank;

public record AddMaterialLinkRequest(
        String chapterId,
        @NotBlank(message = "资料标题不能为空") String title,
        @NotBlank(message = "外链地址不能为空") String url,
        String stage,
        String materialType,
        String copyright,
        String category,
        Boolean publish
) {
}
