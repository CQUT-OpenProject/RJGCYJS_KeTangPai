package com.xinke.ai.agent;

import com.xinke.ai.dto.AiChatRequest;
import com.xinke.analytics.service.impl.AnalyticsServiceImpl;
import com.xinke.analytics.vo.AnalyticsVO;
import com.xinke.analytics.vo.GradeVO;
import com.xinke.common.response.PageResponse;
import com.xinke.course.service.impl.CourseServiceImpl;
import com.xinke.course.vo.ActivityVO;
import com.xinke.course.vo.CourseDetailVO;
import com.xinke.course.vo.CourseVO;
import com.xinke.usercenter.service.impl.UserCenterServiceImpl;
import com.xinke.usercenter.vo.NotificationVO;
import com.xinke.usercenter.vo.TodoVO;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component
public class AiAgent {

    private final CourseServiceImpl courseService;
    private final AnalyticsServiceImpl analyticsService;
    private final UserCenterServiceImpl userCenterService;

    public AiAgent(
            CourseServiceImpl courseService,
            AnalyticsServiceImpl analyticsService,
            UserCenterServiceImpl userCenterService
    ) {
        this.courseService = courseService;
        this.analyticsService = analyticsService;
        this.userCenterService = userCenterService;
    }

    public AiAgentResult run(String authorization, AiChatRequest request) {
        List<AiToolResult> results = new ArrayList<>();
        String message = request.message();

        if ("teacher-dashboard".equals(request.pageType())) {
            results.add(safeTool("teaching_courses", () -> teachingCourses(authorization, request)));
        } else if ("student-dashboard".equals(request.pageType())) {
            results.add(safeTool("learning_courses", () -> learningCourses(authorization, request)));
        }

        String courseIdOrName = firstText(request.pageData(), "courseId", "courseName");
        if (StringUtils.hasText(courseIdOrName)) {
            results.add(safeTool("course_detail", () -> courseDetail(authorization, courseIdOrName)));

            if (containsAny(message, "活动", "章节", "内容", "作业", "课件", "学习", "教学")) {
                results.add(safeTool("course_activities", () -> courseActivities(authorization, courseIdOrName)));
            }

            if (containsAny(message, "学情", "分析", "成绩", "薄弱", "掌握", "全班")) {
                results.add(safeTool("course_analytics", () -> courseAnalytics(authorization, courseIdOrName)));
                results.add(safeTool("course_grades", () -> courseGrades(authorization, courseIdOrName)));
            }
        }

        if (containsAny(message, "待办", "任务", "未完成", "检查", "提醒")) {
            results.add(safeTool("todos", () -> todos(authorization)));
        }

        if (containsAny(message, "通知", "消息", "公告", "提醒")) {
            results.add(safeTool("notifications", () -> notifications(authorization)));
        }

        return new AiAgentResult(results);
    }

    private AiToolResult safeTool(String name, Supplier<String> supplier) {
        try {
            return new AiToolResult(name, true, supplier.get());
        } catch (RuntimeException exception) {
            return new AiToolResult(name, false, name + " 暂不可用：" + exception.getMessage());
        }
    }

    private String teachingCourses(String authorization, AiChatRequest request) {
        PageResponse<CourseVO> response = courseService.listTeachingCourses(
                authorization,
                1,
                20,
                text(request.pageData(), "search")
        );
        return courseListSummary("我教的课程", response.getList(), response.getTotal());
    }

    private String learningCourses(String authorization, AiChatRequest request) {
        PageResponse<CourseVO> response = courseService.listLearningCourses(
                authorization,
                1,
                20,
                text(request.pageData(), "search")
        );
        return courseListSummary("我学的课程", response.getList(), response.getTotal());
    }

    private String courseDetail(String authorization, String courseIdOrName) {
        CourseDetailVO detail = courseService.getCourseDetail(authorization, courseIdOrName);
        return "课程详情：" + detail.name()
                + "，学期：" + blankToDefault(detail.semester(), "未设置")
                + "，成员：" + detail.members()
                + "，加课码：" + blankToDefault(detail.joinCode(), "无")
                + "，课程状态：" + blankToDefault(detail.status(), "未知");
    }

    private String courseActivities(String authorization, String courseIdOrName) {
        List<ActivityVO> activities = courseService.listActivities(authorization, courseIdOrName);
        if (activities.isEmpty()) {
            return "课程活动：暂无活动。";
        }
        String names = activities.stream()
                .limit(6)
                .map(ActivityVO::title)
                .filter(StringUtils::hasText)
                .reduce((left, right) -> left + "、" + right)
                .orElse("暂无标题");
        return "课程活动：共 " + activities.size() + " 个，最近活动包括：" + names;
    }

    private String courseAnalytics(String authorization, String courseIdOrName) {
        AnalyticsVO analytics = analyticsService.analytics(authorization, courseIdOrName);
        return "学情数据：学生数 " + analytics.totalStudents()
                + "，平均分 " + analytics.averageScore()
                + "，参与率 " + analytics.participationRate() + "%。";
    }

    private String courseGrades(String authorization, String courseIdOrName) {
        List<GradeVO> grades = analyticsService.grades(authorization, courseIdOrName);
        if (grades.isEmpty()) {
            return "成绩数据：暂无成绩记录。";
        }
        String students = grades.stream()
                .limit(5)
                .map(item -> item.studentName() + "(" + item.score() + "/" + item.total() + ")")
                .reduce((left, right) -> left + "、" + right)
                .orElse("");
        return "成绩数据：共 " + grades.size() + " 条，样例：" + students;
    }

    private String todos(String authorization) {
        List<TodoVO> todos = userCenterService.todos(authorization);
        long pending = todos.stream().filter(item -> !"completed".equals(item.status())).count();
        String titles = todos.stream()
                .limit(5)
                .map(TodoVO::title)
                .filter(StringUtils::hasText)
                .reduce((left, right) -> left + "、" + right)
                .orElse("无");
        return "待办数据：共 " + todos.size() + " 条，未完成 " + pending + " 条，近期待办：" + titles;
    }

    private String notifications(String authorization) {
        List<NotificationVO> notifications = userCenterService.notifications(authorization);
        long unread = notifications.stream().filter(item -> !item.isRead()).count();
        String titles = notifications.stream()
                .limit(5)
                .map(NotificationVO::title)
                .filter(StringUtils::hasText)
                .reduce((left, right) -> left + "、" + right)
                .orElse("无");
        return "通知数据：共 " + notifications.size() + " 条，未读 " + unread + " 条，最近通知：" + titles;
    }

    private String courseListSummary(String label, List<CourseVO> courses, long total) {
        if (courses.isEmpty()) {
            return label + "：暂无课程。";
        }
        String names = courses.stream()
                .limit(8)
                .map(CourseVO::name)
                .filter(StringUtils::hasText)
                .reduce((left, right) -> left + "、" + right)
                .orElse("暂无名称");
        return label + "：共 " + total + " 门，当前可见：" + names;
    }

    private String firstText(Map<String, Object> data, String... keys) {
        for (String key : keys) {
            String value = text(data, key);
            if (StringUtils.hasText(value)) {
                return value;
            }
        }
        return "";
    }

    private String text(Map<String, Object> data, String key) {
        Object value = data.get(key);
        return value == null ? "" : String.valueOf(value).trim();
    }

    private boolean containsAny(String text, String... keywords) {
        if (!StringUtils.hasText(text)) {
            return false;
        }
        for (String keyword : keywords) {
            if (text.contains(keyword)) {
                return true;
            }
        }
        return false;
    }

    private String blankToDefault(String value, String fallback) {
        return StringUtils.hasText(value) ? value : fallback;
    }
}
