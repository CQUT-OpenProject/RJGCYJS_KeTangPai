package com.xinke.course.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import cn.dev33.satoken.annotation.SaCheckRole;
import cn.dev33.satoken.stp.StpUtil;
import com.xinke.common.response.PageResponse;
import com.xinke.common.vo.IdVO;
import com.xinke.common.vo.SuccessVO;
import com.xinke.course.dto.AddChapterRequest;
import com.xinke.course.dto.AddContentRequest;
import com.xinke.course.dto.AddMaterialLinkRequest;
import com.xinke.course.dto.CreateCourseRequest;
import com.xinke.course.dto.JoinCourseRequest;
import com.xinke.course.dto.PinCourseRequest;
import com.xinke.course.dto.SortMaterialActivitiesRequest;
import com.xinke.course.dto.SortCoursesRequest;
import com.xinke.course.dto.TopicCommentRequest;
import com.xinke.course.dto.UpdateCourseRequest;
import com.xinke.course.service.impl.CourseServiceImpl;
import com.xinke.course.vo.ActivityVO;
import com.xinke.course.vo.CalendarEventVO;
import com.xinke.course.vo.ChapterVO;
import com.xinke.course.vo.CourseDetailVO;
import com.xinke.course.vo.CourseMaterialFileResource;
import com.xinke.course.vo.CoursePackageVO;
import com.xinke.course.vo.CourseVO;
import com.xinke.course.vo.JoinCourseVO;
import com.xinke.course.vo.MemberVO;
import com.xinke.course.vo.TopicCommentVO;
import com.xinke.course.vo.TopicDetailVO;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/courses")
public class CourseController {

    private final CourseServiceImpl courseService;

    public CourseController(CourseServiceImpl courseService) {
        this.courseService = courseService;
    }

    /** 教师创建新课程。 */
    @PostMapping("/create")
    @SaCheckRole("teacher")
    public CourseVO createCourse(
            @Valid @RequestBody CreateCourseRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.createCourse(token, request);
    }

    /** 学生通过邀请码加入课程。 */
    @PostMapping("/join")
    @SaCheckRole("student")
    public JoinCourseVO joinCourse(
            @Valid @RequestBody JoinCourseRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.joinCourse(token, request);
    }

    /** 查询教师正在教学的课程列表。 */
    @GetMapping("/teaching")
    @SaCheckRole("teacher")
    public PageResponse<CourseVO> teaching(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            @RequestParam(required = false) String search
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.listTeachingCourses(token, page, pageSize, search);
    }

    /** 查询学生正在学习的课程列表。 */
    @GetMapping("/learning")
    @SaCheckRole("student")
    public PageResponse<CourseVO> learning(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            @RequestParam(required = false) String search
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.listLearningCourses(token, page, pageSize, search);
    }

    /** 查询当前用户协助管理的课程列表。 */
    @GetMapping("/assisting")
    @SaCheckLogin
    public PageResponse<CourseVO> assisting(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            @RequestParam(required = false) String search
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.listAssistingCourses(token, page, pageSize, search);
    }

    /** 查询当前用户置顶的课程列表。 */
    @GetMapping("/pinned")
    @SaCheckLogin
    public PageResponse<CourseVO> pinned(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            @RequestParam(required = false) String search
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.listPinnedCourses(token, page, pageSize, search);
    }

    /** 查询当前用户归档的课程列表。 */
    @GetMapping("/archived")
    @SaCheckLogin
    public PageResponse<CourseVO> archived(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            @RequestParam(required = false) String search
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.listArchivedCourses(token, page, pageSize, search);
    }

    /** 查询指定课程详情。 */
    @GetMapping("/{courseId}")
    @SaCheckLogin
    public CourseDetailVO detail(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.getCourseDetail(token, courseId);
    }

    /** 教师更新指定课程信息。 */
    @PutMapping("/{courseId}")
    @SaCheckRole("teacher")
    public CourseVO update(
            @PathVariable String courseId,
            @RequestBody UpdateCourseRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.updateCourse(token, courseId, request);
    }

    /** 教师停用指定课程的加课码。 */
    @PutMapping("/{courseId}/join-code/disable")
    @SaCheckRole("teacher")
    public CourseVO disableJoinCode(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.disableJoinCode(token, courseId);
    }

    /** 教师重置指定课程的加课码。 */
    @PutMapping("/{courseId}/join-code/reset")
    @SaCheckRole("teacher")
    public CourseVO resetJoinCode(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.resetJoinCode(token, courseId);
    }

    /** 设置或取消当前用户对指定课程的置顶。 */
    @PutMapping("/{courseId}/pin")
    @SaCheckLogin
    public SuccessVO pin(
            @PathVariable String courseId,
            @Valid @RequestBody PinCourseRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.togglePin(token, courseId, request);
    }

    /** 教师结课指定课程。 */
    @PutMapping("/{courseId}/close")
    @SaCheckRole("teacher")
    public SuccessVO close(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.closeCourse(token, courseId);
    }

    /** 当前用户归档指定课程。 */
    @PutMapping("/{courseId}/archive")
    @SaCheckLogin
    public SuccessVO archive(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.archiveCourse(token, courseId);
    }

    /** 当前用户恢复指定归档课程。 */
    @PutMapping("/{courseId}/restore")
    @SaCheckLogin
    public SuccessVO restore(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.restoreCourse(token, courseId);
    }

    /** 教师删除指定课程。 */
    @DeleteMapping("/{courseId}")
    @SaCheckRole("teacher")
    public SuccessVO delete(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.deleteCourse(token, courseId);
    }

    /** 当前用户退出指定课程。 */
    @DeleteMapping("/{courseId}/members/me")
    @SaCheckLogin
    public SuccessVO leave(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.leaveCourse(token, courseId);
    }

    /** 教师复制指定课程为新课程。 */
    @PostMapping("/{courseId}/copy")
    @SaCheckRole("teacher")
    public CourseVO copy(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.copyCourse(token, courseId);
    }

    /** 查询指定课程的成员列表。 */
    @GetMapping("/{courseId}/members")
    @SaCheckLogin
    public List<MemberVO> members(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.listMembers(token, courseId);
    }

    /** 保存当前用户的课程排序。 */
    @PutMapping("/sort")
    @SaCheckLogin
    public SuccessVO sort(
            @RequestBody SortCoursesRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.sortCourses(token, request);
    }

    /** 查询指定课程的动态列表。 */
    @GetMapping("/{courseId}/activities")
    @SaCheckLogin
    public List<ActivityVO> activities(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.listActivities(token, courseId);
    }

    /** 查询指定课程的章节目录。 */
    @GetMapping("/{courseId}/chapters")
    @SaCheckLogin
    public List<ChapterVO> chapters(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.listChapters(token, courseId);
    }

    /** 教师为指定课程新增章节。 */
    @PostMapping("/{courseId}/chapters")
    @SaCheckRole("teacher")
    public IdVO addChapter(
            @PathVariable String courseId,
            @Valid @RequestBody AddChapterRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.addChapter(token, courseId, request);
    }

    /** 教师为指定课程新增内容资源。 */
    @PostMapping("/{courseId}/contents")
    @SaCheckRole("teacher")
    public IdVO addContent(
            @PathVariable String courseId,
            @Valid @RequestBody AddContentRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.addContent(token, courseId, request);
    }

    /** 查询指定话题详情及评论。 */
    @GetMapping("/{courseId}/topics/{topicId}")
    @SaCheckLogin
    public TopicDetailVO topicDetail(
            @PathVariable String courseId,
            @PathVariable String topicId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.getTopicDetail(token, courseId, topicId);
    }

    /** 查询指定话题评论。 */
    @GetMapping("/{courseId}/topics/{topicId}/comments")
    @SaCheckLogin
    public List<TopicCommentVO> topicComments(
            @PathVariable String courseId,
            @PathVariable String topicId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.listTopicComments(token, courseId, topicId);
    }

    /** 当前课程成员发表话题评论。 */
    @PostMapping("/{courseId}/topics/{topicId}/comments")
    @SaCheckLogin
    public TopicCommentVO addTopicComment(
            @PathVariable String courseId,
            @PathVariable String topicId,
            @Valid @RequestBody TopicCommentRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.addTopicComment(token, courseId, topicId, request);
    }

    /** 查询指定资料评论。 */
    @GetMapping("/{courseId}/materials/{activityId}/comments")
    @SaCheckLogin
    public List<TopicCommentVO> materialComments(
            @PathVariable String courseId,
            @PathVariable String activityId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.listMaterialComments(token, courseId, activityId);
    }

    /** 当前课程成员发表资料评论。 */
    @PostMapping("/{courseId}/materials/{activityId}/comments")
    @SaCheckLogin
    public TopicCommentVO addMaterialComment(
            @PathVariable String courseId,
            @PathVariable String activityId,
            @Valid @RequestBody TopicCommentRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.addMaterialComment(token, courseId, activityId, request);
    }

    /** 教师从外链导入资料。 */
    @PostMapping("/{courseId}/materials/link")
    @SaCheckRole("teacher")
    public IdVO addMaterialLink(
            @PathVariable String courseId,
            @Valid @RequestBody AddMaterialLinkRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.addMaterialLink(token, courseId, request);
    }

    /** 教师上传本机资料。 */
    @PostMapping("/{courseId}/materials/upload")
    @SaCheckRole("teacher")
    public IdVO uploadMaterial(
            @PathVariable String courseId,
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String title,
            @RequestParam(required = false) String chapterId,
            @RequestParam(required = false) String stage,
            @RequestParam(required = false) String materialType,
            @RequestParam(required = false) String copyright,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Boolean publish
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.uploadMaterial(token, courseId, file, title, chapterId, stage, materialType, copyright, category, publish);
    }

    /** 下载或预览资料文件。 */
    @GetMapping("/{courseId}/materials/{activityId}/file")
    @SaCheckLogin
    public ResponseEntity<Resource> materialFile(
            @PathVariable String courseId,
            @PathVariable String activityId,
            @RequestParam(defaultValue = "false") boolean inline
    ) {
        String token = StpUtil.getTokenValue();
        CourseMaterialFileResource file = courseService.downloadMaterial(token, courseId, activityId, inline);
        ContentDisposition disposition = (inline ? ContentDisposition.inline() : ContentDisposition.attachment())
                .filename(file.fileName(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .contentLength(file.contentLength())
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(file.resource());
    }

    /** 学生更新资料学习状态。 */
    @PostMapping("/{courseId}/materials/{activityId}/study")
    @SaCheckLogin
    public SuccessVO studyMaterial(
            @PathVariable String courseId,
            @PathVariable String activityId,
            @RequestParam(defaultValue = "learning") String status
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.markMaterialStudy(token, courseId, activityId, status);
    }

    /** 发布或取消发布资料。 */
    @PutMapping("/{courseId}/materials/{activityId}/publish")
    @SaCheckRole("teacher")
    public SuccessVO publishMaterial(
            @PathVariable String courseId,
            @PathVariable String activityId,
            @RequestParam(defaultValue = "true") boolean published
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.setMaterialPublished(token, courseId, activityId, published);
    }

    /** 删除资料。 */
    @DeleteMapping("/{courseId}/materials/{activityId}")
    @SaCheckRole("teacher")
    public SuccessVO deleteMaterial(
            @PathVariable String courseId,
            @PathVariable String activityId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.deleteMaterial(token, courseId, activityId);
    }

    /** 教师保存资料排序。 */
    @PutMapping("/{courseId}/materials/order")
    @SaCheckRole("teacher")
    public SuccessVO sortMaterials(
            @PathVariable String courseId,
            @RequestBody SortMaterialActivitiesRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.sortMaterials(token, courseId, request);
    }

    /** 查询指定课程的日历事件。 */
    @GetMapping("/{courseId}/calendar")
    @SaCheckLogin
    public List<CalendarEventVO> calendar(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.listCalendar(token, courseId);
    }

    /** 生成指定课程的课程包。 */
    @PostMapping("/{courseId}/package")
    @SaCheckLogin
    public CoursePackageVO createPackage(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return courseService.createPackage(token, courseId);
    }
}

