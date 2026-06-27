package com.xinke.course.vo;

import java.time.LocalDateTime;

public record MemberVO(
        String id,
        String name,
        String role,
        String avatar,
        LocalDateTime joinedAt,
        String account,
        String studentNo,
        String tag,
        String groupName
) {
}

