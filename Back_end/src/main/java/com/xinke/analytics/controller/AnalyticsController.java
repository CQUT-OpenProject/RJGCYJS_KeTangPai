package com.xinke.analytics.controller;

import com.xinke.analytics.service.AnalyticsService;
import com.xinke.analytics.vo.AchievementVO;
import com.xinke.analytics.vo.AnalyticsVO;
import com.xinke.analytics.vo.CourseIntroductionVO;
import com.xinke.analytics.vo.GradeVO;
import com.xinke.analytics.vo.KnowledgeGraphVO;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/{courseId}")
    public AnalyticsVO analytics(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return analyticsService.analytics(authorization, courseId);
    }

    @GetMapping("/{courseId}/grades")
    public List<GradeVO> grades(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return analyticsService.grades(authorization, courseId);
    }

    @GetMapping("/{courseId}/achievement")
    public AchievementVO achievement(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return analyticsService.achievement(authorization, courseId);
    }

    @GetMapping("/{courseId}/introduction")
    public CourseIntroductionVO introduction(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return analyticsService.introduction(authorization, courseId);
    }

    @GetMapping("/{courseId}/knowledge-graph")
    public KnowledgeGraphVO knowledgeGraph(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return analyticsService.knowledgeGraph(authorization, courseId);
    }
}

