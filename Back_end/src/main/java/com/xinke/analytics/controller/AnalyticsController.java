package com.xinke.analytics.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import com.xinke.analytics.service.impl.AnalyticsServiceImpl;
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

    /** 查询指定课程的成绩列表。 */
    @GetMapping("/{courseId}/grades")
    @SaCheckLogin
    public List<GradeVO> grades(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return analyticsService.grades(authorization, courseId);
    }

    /** 查询指定课程的学习成就信息。 */
    @GetMapping("/{courseId}/achievement")
    @SaCheckLogin
    public AchievementVO achievement(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return analyticsService.achievement(authorization, courseId);
    }

    /** 查询指定课程的课程介绍信息。 */
    @GetMapping("/{courseId}/introduction")
    @SaCheckLogin
    public CourseIntroductionVO introduction(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return analyticsService.introduction(authorization, courseId);
    }

    /** 查询指定课程的知识图谱数据。 */
    @GetMapping("/{courseId}/knowledge-graph")
    @SaCheckLogin
    public KnowledgeGraphVO knowledgeGraph(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return analyticsService.knowledgeGraph(authorization, courseId);
    }
}

