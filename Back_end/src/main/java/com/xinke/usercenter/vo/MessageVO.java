package com.xinke.usercenter.vo;

import java.time.LocalDateTime;

public record MessageVO(String id, String senderName, String senderAvatar, String content, boolean isRead, LocalDateTime createdAt) {
}

