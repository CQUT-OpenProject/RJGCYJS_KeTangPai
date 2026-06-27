package com.xinke.homework.dto;

import java.util.List;

public record SubmitHomeworkRequest(
        String message,
        List<String> attachmentIds
) {
}
