package com.xinke.analytics.service;

import com.xinke.analytics.vo.AchievementVO;
import com.xinke.analytics.vo.AnalyticsVO;
import com.xinke.analytics.vo.CourseIntroductionVO;
import com.xinke.analytics.vo.GradeVO;
import com.xinke.analytics.vo.KnowledgeGraphVO;
import java.util.List;

public interface AnalyticsService {

    AnalyticsVO analytics(String authorization, String courseId);

    List<GradeVO> grades(String authorization, String courseId);

    AchievementVO achievement(String authorization, String courseId);

    CourseIntroductionVO introduction(String authorization, String courseId);

    KnowledgeGraphVO knowledgeGraph(String authorization, String courseId);
}

