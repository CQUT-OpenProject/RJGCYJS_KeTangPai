package com.xinke.analytics.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import com.xinke.analytics.service.impl.AnalyticsServiceImpl;
import com.xinke.analytics.vo.AnalyticsVO;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/analytics")
public class AnalyticsController {

    private final AnalyticsServiceImpl analyticsService;

    public AnalyticsController(AnalyticsServiceImpl analyticsService) {
        this.analyticsService = analyticsService;
    }

    /** 查询指定课程的学情分析总览。 */
    @GetMapping("/{courseId}")
    @SaCheckLogin
    public AnalyticsVO analytics(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return analyticsService.analytics(authorization, courseId);
    }
}

