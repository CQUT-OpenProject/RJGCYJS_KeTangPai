package com.xinke.homework.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record ReviewHomeworkRequest(
        @NotNull(message = "分数不能为空")
        @DecimalMin(value = "0.0", message = "分数不能小于0") BigDecimal score,
        @DecimalMin(value = "0.1", message = "满分必须大于0") BigDecimal totalScore,
        String feedback
) {
}
