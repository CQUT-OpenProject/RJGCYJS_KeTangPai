package com.xinke.course.vo;

import java.time.LocalDateTime;

public record MemberVO(String id, String name, String role, String avatar, LocalDateTime joinedAt) {
}

