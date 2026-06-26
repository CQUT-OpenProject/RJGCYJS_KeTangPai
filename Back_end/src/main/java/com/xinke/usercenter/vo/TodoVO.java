package com.xinke.usercenter.vo;

import java.time.LocalDateTime;

public record TodoVO(String id, String title, String type, LocalDateTime deadline, String status) {
}

