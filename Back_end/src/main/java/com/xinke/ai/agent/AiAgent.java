package com.xinke.ai.agent;
/**获取一些service 数据  包括了课程和课程详情  统一注入提示词到ai */
import com.xinke.ai.dto.AiChatRequest;
import com.xinke.common.response.PageResponse;
import com.xinke.course.service.impl.CourseServiceImpl;
import com.xinke.course.vo.ActivityVO;
import com.xinke.course.vo.CourseDetailVO;
import com.xinke.course.vo.CourseVO;
import com.xinke.usercenter.service.impl.UserCenterServiceImpl;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component/*被spring管理  注入两个service可以查询课程数据和用户中心数据 */
public class AiAgent {

    private final CourseServiceImpl courseService;
    private final UserCenterServiceImpl userCenterService;

    public AiAgent(
            CourseServiceImpl courseService,
            UserCenterServiceImpl userCenterService
    ) {
        this.courseService = courseService;
        this.userCenterService = userCenterService;
    }
/*获取课程列表  包含了课程id根据id获取详情  涉及教学活动额外获取教学活动 */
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

        }

        return new AiAgentResult(results);
    }

    private AiToolResult safeTool(String name, Supplier<String> supplier) {
        try {
            return new AiToolResult(name, true, supplier.get());
        } catch (RuntimeException exception) {
            return new AiToolResult(name, false, name + " 暂不可用：" + exception.getMessage());
        }
    }/*管理异常 */
/** 获取教学课程列表 */
    private String teachingCourses(String authorization, AiChatRequest request) {
        PageResponse<CourseVO> response = courseService.listTeachingCourses(
                authorization,
                1,
                20,
                text(request.pageData(), "search")
        );
        return courseListSummary("我教的课程", response.getList(), response.getTotal());
    }
/** 获取学习课程列表 */
    private String learningCourses(String authorization, AiChatRequest request) {
        PageResponse<CourseVO> response = courseService.listLearningCourses(
                authorization,
                1,
                20,
                text(request.pageData(), "search")
        );
        return courseListSummary("我学的课程", response.getList(), response.getTotal());
    }
/** 根据课程id或名称获取课程详情 */
    private String courseDetail(String authorization, String courseIdOrName) {
        CourseDetailVO detail = courseService.getCourseDetail(authorization, courseIdOrName);
        return "课程详情：" + detail.name()
                + "，学期：" + blankToDefault(detail.semester(), "未设置")
                + "，成员：" + detail.members()
                + "，加课码：" + blankToDefault(detail.joinCode(), "无")
                + "，课程状态：" + blankToDefault(detail.status(), "未知");
    }
/** 根据课程id或名称获取课程活动 */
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

    /*课程列表摘要*/

    /*课程列表摘要*/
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

    /*从数据中获取第一个非空文本值*/
    private String firstText(Map<String, Object> data, String... keys) {
        for (String key : keys) {
            String value = text(data, key);
            if (StringUtils.hasText(value)) {
                return value;
            }
        }
        return "";
    }

    /*从数据中获取文本值*/
    private String text(Map<String, Object> data, String key) {
        Object value = data.get(key);
        return value == null ? "" : String.valueOf(value).trim();
    }
    /*判断文本是否包含任何关键字*/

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
    /*将空字符串替换为默认值*/

    private String blankToDefault(String value, String fallback) {
        return StringUtils.hasText(value) ? value : fallback;
    }
}
