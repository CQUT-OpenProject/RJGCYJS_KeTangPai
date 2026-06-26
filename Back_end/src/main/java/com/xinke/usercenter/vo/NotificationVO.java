package com.xinke.usercenter.vo;

import java.time.LocalDateTime;

public record NotificationVO(String id, String title, String content, String type, boolean isRead, LocalDateTime createdAt) {
}

