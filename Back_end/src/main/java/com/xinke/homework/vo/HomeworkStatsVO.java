package com.xinke.homework.vo;

public record HomeworkStatsVO(
        long total,
        long reviewed,
        long unreviewed,
        long unsubmitted,
        long submitted
) {
}
