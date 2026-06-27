package com.xinke.course.vo;

import java.util.List;

public record TopicDetailVO(
        CourseDetailVO course,
        ActivityVO activity,
        List<TopicCommentVO> comments
) {
}
